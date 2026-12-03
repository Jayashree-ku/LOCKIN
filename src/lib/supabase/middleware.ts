import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, getSupabaseUrl, getSupabaseAnonKey } from './client';
import { isOnboardingCompleted } from './onboarding';

// Public authentication routes
const PUBLIC_AUTH_ROUTES = [
  '/login',
  '/signup',
  '/forgot-password',
  '/auth/callback',
];

const redirectWithCookies = (url: URL, supabaseResponse: NextResponse) => {
  const redirectResponse = NextResponse.redirect(url);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
  });
  return redirectResponse;
};

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  const isAuthRoute = PUBLIC_AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + '/')
  );

  // If Supabase is not configured, block protected routes cleanly without mock auth
  if (!isSupabaseConfigured()) {
    if (!isAuthRoute) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/login';
      return NextResponse.redirect(redirectUrl);
    }
    return supabaseResponse;
  }

  const supabaseUrl = getSupabaseUrl();
  const supabaseKey = getSupabaseAnonKey();

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: Verify session with Supabase server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthenticated = Boolean(user);

  // Unauthenticated visitor accessing root '/' -> redirect to /login
  if (!isAuthenticated && pathname === '/') {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    return redirectWithCookies(redirectUrl, supabaseResponse);
  }

  // Unauthenticated user accessing any protected route -> redirect to /login
  if (!isAuthenticated && !isAuthRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set(
      'next',
      request.nextUrl.pathname + request.nextUrl.search
    );
    return redirectWithCookies(redirectUrl, supabaseResponse);
  }

  // Authenticated user checks onboarding completion in Supabase
  if (isAuthenticated && user) {
    // Allow auth callback and password reset routes without interference
    if (pathname.startsWith('/auth/callback') || pathname === '/forgot-password') {
      return supabaseResponse;
    }

    const { data: pref } = await supabase
      .from('student_preferences')
      .select('quiz_answers, favourite_subjects, work_interests')
      .eq('student_id', user.id)
      .maybeSingle();

    const onboarded = isOnboardingCompleted(pref);

    // Authenticated visitor accessing root '/' -> send to dashboard (if onboarded) or onboarding
    if (pathname === '/') {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = onboarded ? '/dashboard' : '/onboarding';
      return redirectWithCookies(redirectUrl, supabaseResponse);
    }

    // Authenticated user visiting /login or /signup -> redirect to onboarding or intended destination
    if (pathname === '/login' || pathname === '/signup') {
      if (!onboarded) {
        const redirectUrl = new URL('/onboarding', request.url);
        return redirectWithCookies(redirectUrl, supabaseResponse);
      }

      const nextParam = request.nextUrl.searchParams.get('next');
      const targetPath =
        nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
          ? nextParam
          : '/dashboard';
      const redirectUrl = new URL(targetPath, request.url);
      return redirectWithCookies(redirectUrl, supabaseResponse);
    }

    // Require onboarding completion before accessing dashboard/app routes
    if (!onboarded && pathname !== '/onboarding') {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/onboarding';
      redirectUrl.search = '';
      return redirectWithCookies(redirectUrl, supabaseResponse);
    }

    // Do not repeatedly show onboarding once completed unless ?edit=true is requested
    if (
      onboarded &&
      pathname === '/onboarding' &&
      request.nextUrl.searchParams.get('edit') !== 'true'
    ) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/dashboard';
      redirectUrl.search = '';
      return redirectWithCookies(redirectUrl, supabaseResponse);
    }
  }

  return supabaseResponse;
}

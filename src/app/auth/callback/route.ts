import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isOnboardingCompleted } from '@/lib/supabase/onboarding';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextParam = searchParams.get('next');
  const oauthError = searchParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description');

  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : '/dashboard';

  if (oauthError) {
    const message = oauthErrorDesc || 'Authentication was cancelled or failed.';
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(message)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent('Authentication verification code missing. Please try again.')}`
    );
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent('Supabase is not configured.')}`
    );
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(exchangeError.message || 'Unable to sign in. Please try again.')}`
    );
  }

  // Inspect authenticated user and onboarding status
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    // Ensure profile exists for OAuth or new users
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (!existingProfile) {
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Lockin Student';
      const avatarUrl =
        user.user_metadata?.avatar_url || user.user_metadata?.picture || '';

      await supabase.from('profiles').upsert(
        {
          id: user.id,
          full_name: fullName,
          avatar_url: avatarUrl,
          education_level: '12th Grade',
          current_year: 1,
        },
        { onConflict: 'id' }
      );
    }

    let { data: prefData } = await supabase
      .from('student_preferences')
      .select('quiz_answers, favourite_subjects, work_interests')
      .eq('student_id', user.id)
      .maybeSingle();

    if (!prefData) {
      const { data: createdPref } = await supabase
        .from('student_preferences')
        .upsert(
          {
            student_id: user.id,
            has_chosen_branch: false,
            favourite_subjects: [],
            academic_interests: [],
            work_interests: [],
            learning_preferences: [],
            quiz_answers: {},
          },
          { onConflict: 'student_id' }
        )
        .select('quiz_answers, favourite_subjects, work_interests')
        .single();
      prefData = createdPref;
    }

    if (!isOnboardingCompleted(prefData)) {
      return NextResponse.redirect(`${origin}/onboarding`);
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}

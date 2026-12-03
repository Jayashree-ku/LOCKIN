import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

export const getSupabaseUrl = (): string => {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
};

export const getSupabaseAnonKey = (): string => {
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const publishableKey = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim();
  return anonKey || publishableKey;
};

export const isSupabaseConfigured = (): boolean => {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  return Boolean(
    url &&
    key &&
    url.startsWith('https://') &&
    !url.includes('your-project-id')
  );
};

let browserClient: SupabaseClient | null = null;

export const createClient = () => {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient(
      getSupabaseUrl(),
      getSupabaseAnonKey()
    );
  }

  return browserClient;
};

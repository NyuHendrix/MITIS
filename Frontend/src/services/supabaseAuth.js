import { createClient } from '@supabase/supabase-js';
import env from '../config/env.js';

const STORAGE_KEY = 'mitis-supabase-oauth';

function hasValidSupabaseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

const supabase = hasValidSupabaseUrl(env.supabaseUrl) && env.supabaseAnonKey
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
        storage: window.sessionStorage,
        storageKey: STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: false
      }
    })
  : null;

export function getSupabaseClient() {
  if (!supabase) {
    throw new Error('Google no está configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export async function beginGoogleOAuth() {
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { prompt: 'select_account' }
    }
  });
  if (error) throw error;
}

export async function clearSupabaseOAuthSession() {
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

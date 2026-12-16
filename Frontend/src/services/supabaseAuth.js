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

let authStateSubscription = null;

/**
 * Devuelve el cliente de Supabase configurado.
 * @throws {Error} Si Supabase no está configurado.
 */
export function getSupabaseClient() {
  if (!supabase) {
    throw new Error('Google no está configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

/**
 * Inicia el flujo de OAuth con Google.
 */
export async function beginGoogleOAuth() {
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`
    }
  });
  if (error) throw error;
}

/**
 * Cierra sesión solo en el navegador/pestaña actual.
 * Las sesiones en otros dispositivos o pestañas permanecen activas.
 * Úsalo cuando solo quieras limpiar la sesión local sin afectar otros dispositivos.
 */
export async function signOutLocal() {
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

/**
 * Cierra sesión de forma GLOBAL para el usuario autenticado.
 * Revoca todos los refresh tokens y cierra sesiones en todos los dispositivos
 * y pestañas. No elimina al usuario de auth.users.
 * Úsalo en el botón de "Cerrar sesión" para evitar sesiones huérfanas.
 */
export async function signOutGlobal() {
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut({ scope: 'global' });
  if (error) throw error;
}

/**
 * Mantiene retrocompatibilidad: antes se llamaba clearSupabaseOAuthSession.
 * Ahora cierra sesión globalmente tras un login OAuth exitoso.
 */
export async function clearSupabaseOAuthSession() {
  await signOutGlobal();
}

/**
 * Suscribe un callback a los cambios de estado de autenticación de Supabase.
 * Devuelve una función para cancelar la suscripción.
 * Eventos: SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, USER_UPDATED, PASSWORD_RECOVERY.
 * Si Supabase no está configurado devuelve una cancelación vacía: el inicio de
 * sesión por email y contraseña no depende de Supabase y la app no debe romperse.
 */
export function subscribeToAuthStateChange(callback) {
  if (!supabase) {
    return () => {};
  }
  if (authStateSubscription) {
    authStateSubscription.data?.subscription?.unsubscribe?.();
  }
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  authStateSubscription = data;
  return () => {
    if (authStateSubscription?.subscription) {
      authStateSubscription.subscription.unsubscribe();
    }
    authStateSubscription = null;
  };
}

/**
 * Cancela la suscripción activa a onAuthStateChange (si existe).
 */
export function unsubscribeFromAuthStateChange() {
  if (authStateSubscription?.subscription) {
    authStateSubscription.subscription.unsubscribe();
  }
  authStateSubscription = null;
}

/**
 * Comprueba si existe una sesión de Supabase activa (sin lanzar error si no hay cliente).
 */
export async function getSupabaseSession() {
  try {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) return null;
    return data?.session ?? null;
  } catch {
    return null;
  }
}

/**
 * @module src/api/auth.api
 * @responsibility Llamadas de autenticación al backend.
 * @requirements RF-01, RF-02, RF-03
 */
import httpClient from './httpClient.js';
import env from '../config/env.js';
import mockUsers from '../services/mocks/users.js';
import { getSupabaseClient } from '../services/supabaseAuth.js';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const DEMO_ADMIN_PASSWORD = 'MitisDemo2026!';
export const demoAdminCredentials = Object.freeze({
  email: 'ana@cafecentral.cr',
  password: DEMO_ADMIN_PASSWORD
});

function mockAuth(payload = {}) {
  const email = String(payload.email || '').trim().toLowerCase();
  const user = mockUsers.find((item) => item.email.toLowerCase() === email);
  if (!user || user.role !== 'admin' || payload.password !== DEMO_ADMIN_PASSWORD) {
    throw new Error('Correo o contraseña incorrectos.');
  }
  return { token: `demo.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.mitis`, user };
}

export const authApi = {
  login: async (payload) => {
    if (env.useMocks) { await delay(); return mockAuth(payload); }
    if (env.supabaseUrl && env.supabaseAnonKey) {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password
      });
      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email, company_id, role')
        .eq('id', data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) throw new Error('No se encontró el perfil de esta cuenta.');

      return {
        user: {
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name,
          role: profile.role,
          organizacion_id: profile.company_id
        }
      };
    }
    return httpClient.post('/auth/login', payload);
  },
  register: async (payload) => {
    if (env.useMocks) return delay().then(() => ({ ok: true }));
    if (env.supabaseUrl && env.supabaseAnonKey) {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            role: 'pyme',
            full_name: payload.fullName,
            company_name: payload.organization
          }
        }
      });
      if (error) throw error;
      return { ok: true, user: data.user };
    }
    return httpClient.post('/auth/register', {
      email: payload.email,
      password: payload.password,
      organization: payload.organization,
      taxId: payload.taxId,
      termsAccepted: payload.terms,
      privacyAccepted: payload.privacy,
      aiRecommendations: payload.ai,
      monthlyReport: payload.monthlyReport
    });
  },
  googleLogin: (accessToken) => httpClient.post('/auth/oauth/google', { accessToken }),
  googleRegister: (payload) => httpClient.post('/auth/oauth/google/register', payload),
  forgotPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/forgot-password', payload),
  resetPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/reset-password', payload),
  me: async () => {
    if (env.useMocks) { await delay(80); return { user: mockUsers[0] }; }
    if (env.supabaseUrl && env.supabaseAnonKey) {
      const supabase = getSupabaseClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw Object.assign(new Error('No autenticado'), { status: 401 });

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, company_id, role')
        .eq('id', sessionData.session.user.id)
        .maybeSingle();
      if (error) throw error;
      if (!profile) throw Object.assign(new Error('No autenticado'), { status: 401 });
      return {
        user: {
          id: profile.id,
          email: profile.email,
          fullName: profile.full_name,
          role: profile.role,
          organizacion_id: profile.company_id
        }
      };
    }
    return httpClient.get('/auth/me');
  },
  logout: async () => {
    if (env.useMocks) { await delay(60); return { mensaje: 'Sesión cerrada.' }; }
    if (env.supabaseUrl && env.supabaseAnonKey) {
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
      if (error) throw error;
      return { mensaje: 'Sesión cerrada.' };
    }
    return httpClient.post('/auth/logout');
  }
};
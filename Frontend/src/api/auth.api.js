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
    return httpClient.post('/auth/login', payload);
  },
  register: async (payload) => {
    if (env.useMocks) return delay().then(() => ({ ok: true }));
    return httpClient.post('/auth/register', {
      email: payload.email,
      password: payload.password,
      fullName: payload.fullName,
      organization: payload.organization,
      taxId: payload.taxId,
      plan: payload.plan,
      billingCycle: payload.billingCycle,
      termsAccepted: payload.terms,
      privacyAccepted: payload.privacy,
      aiRecommendations: payload.ai,
      monthlyReport: payload.monthlyReport,
      ...(payload.turnstileToken ? { turnstileToken: payload.turnstileToken } : {})
    });
  },
  googleLogin: (accessToken) => httpClient.post('/auth/oauth/google', { accessToken }),
  googleRegister: (payload) => httpClient.post('/auth/oauth/google/register', {
    ...payload,
    plan: payload.plan,
    billingCycle: payload.billingCycle
  }),
  updateProfile: (payload) => httpClient.patch('/auth/profile', payload),
  requestEmailChange: (payload) => httpClient.post('/auth/profile/email', payload),
  confirmEmail: (token) => httpClient.post('/auth/confirm-email', { token }),
  changePassword: (payload) => httpClient.post('/auth/profile/password', payload),
  createAvatarUploadUrl: (payload) => httpClient.post('/auth/profile/avatar-upload-url', payload),
  saveAvatar: (path) => httpClient.post('/auth/profile/avatar', { path }),
  avatarUrl: () => httpClient.get('/auth/profile/avatar'),
  forgotPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/forgot-password', payload),
  resetPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/reset-password', payload),
  me: async () => {
    if (env.useMocks) { await delay(80); return { user: mockUsers[0] }; }
    return httpClient.get('/auth/me');
  },
  logout: async () => {
    if (env.useMocks) { await delay(60); return { mensaje: 'Sesión cerrada.' }; }
    let response;
    try {
      response = await httpClient.post('/auth/logout');
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    if (env.supabaseUrl && env.supabaseAnonKey) {
      // Cierre de sesión GLOBAL: revoca todos los refresh tokens del usuario
      // para evitar sesiones huérfanas en otros dispositivos o pestañas.
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'global' });
      if (error) throw error;
    }
    return response || { mensaje: 'Sesión cerrada.' };
  }
};
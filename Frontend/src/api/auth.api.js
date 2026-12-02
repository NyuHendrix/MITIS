/**
 * @module src/api/auth.api
 * @responsibility Llamadas de autenticación al backend.
 * @requirements RF-01, RF-02, RF-03
 */
import httpClient from './httpClient.js';
import env from '../config/env.js';
import mockUsers from '../services/mocks/users.js';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

function mockAuth(payload = {}) {
  const role = payload.role || 'admin';
  const user = mockUsers.find((item) => item.role === role) || mockUsers[0];
  return { token: `demo.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.mitis`, user };
}

export const authApi = {
  login: async (payload) => {
    if (env.useMocks) { await delay(); return mockAuth(payload); }
    return httpClient.post('/auth/login', payload);
  },
  register: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/register', payload),
  forgotPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/forgot-password', payload),
  resetPassword: (payload) => env.useMocks ? delay().then(() => ({ ok: true })) : httpClient.post('/auth/reset-password', payload),
  me: async () => {
    if (env.useMocks) { await delay(80); return { user: mockUsers[0] }; }
    return httpClient.get('/auth/me');
  },
  logout: async () => {
    if (env.useMocks) { await delay(60); return { mensaje: 'Sesión cerrada.' }; }
    return httpClient.post('/auth/logout');
  }
};
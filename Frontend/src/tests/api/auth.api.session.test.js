import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  env: {
    useMocks: false,
    supabaseUrl: 'https://project.supabase.co',
    supabaseAnonKey: 'test-publishable-key'
  },
  httpClient: { get: vi.fn(), post: vi.fn() },
  supabaseAuth: { getSession: vi.fn(), signOut: vi.fn() },
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn()
}));

vi.mock('../../config/env.js', () => ({ default: mocks.env }));
vi.mock('../../api/httpClient.js', () => ({ default: mocks.httpClient }));
vi.mock('../../services/supabaseAuth.js', () => ({
  getSupabaseClient: () => ({ auth: mocks.supabaseAuth, from: mocks.from })
}));

import { authApi } from '../../api/auth.api.js';

describe('authApi cookie-backed session', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.env.useMocks = false;
    mocks.env.supabaseUrl = 'https://project.supabase.co';
    mocks.env.supabaseAnonKey = 'test-publishable-key';
    mocks.from.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });
  });

  test('uses backend email/password login even when Supabase is configured', async () => {
    const user = { id: 'master-id', role: 'admin_maestro' };
    mocks.httpClient.post.mockResolvedValue({ user });

    await expect(authApi.login({ email: 'master@example.test', password: 'password' }))
      .resolves.toEqual({ user });
    expect(mocks.httpClient.post).toHaveBeenCalledWith(
      '/auth/login',
      { email: 'master@example.test', password: 'password' }
    );
    expect(mocks.supabaseAuth.getSession).not.toHaveBeenCalled();
  });

  test('registers any email through the backend and receives the backend session', async () => {
    const response = { ok: true, user: { id: 'new-user', role: 'pyme' } };
    mocks.httpClient.post.mockResolvedValue(response);

    await expect(authApi.register({
      email: 'owner@example.test',
      password: 'secure-password',
      confirmation: 'secure-password',
      fullName: 'Owner Name',
      organization: 'Owner Business',
      taxId: '',
      terms: true,
      privacy: true,
      ai: false,
      monthlyReport: false
    })).resolves.toEqual(response);

    expect(mocks.httpClient.post).toHaveBeenCalledWith('/auth/register', {
      email: 'owner@example.test',
      password: 'secure-password',
      fullName: 'Owner Name',
      organization: 'Owner Business',
      taxId: '',
      termsAccepted: true,
      privacyAccepted: true,
      aiRecommendations: false,
      monthlyReport: false
    });
    expect(mocks.supabaseAuth.getSession).not.toHaveBeenCalled();
  });

  test('restores session only from the backend cookie', async () => {
    mocks.httpClient.get.mockResolvedValue({
      id: 'master-id',
      role: 'admin_maestro'
    });

    await expect(authApi.me()).resolves.toEqual({
      id: 'master-id',
      role: 'admin_maestro'
    });
    expect(mocks.httpClient.get).toHaveBeenCalledWith('/auth/me');
    expect(mocks.supabaseAuth.getSession).not.toHaveBeenCalled();
  });

  test('keeps an expired backend session unauthenticated rather than using a stale Supabase session', async () => {
    mocks.httpClient.get.mockRejectedValue(Object.assign(new Error('No backend session'), { status: 401 }));

    await expect(authApi.me()).rejects.toMatchObject({ status: 401 });
    expect(mocks.supabaseAuth.getSession).not.toHaveBeenCalled();
  });

  test('does not hide backend failures other than an unauthenticated response', async () => {
    const serverError = Object.assign(new Error('Backend unavailable'), { status: 500 });
    mocks.httpClient.get.mockRejectedValue(serverError);

    await expect(authApi.me()).rejects.toBe(serverError);
    expect(mocks.supabaseAuth.getSession).not.toHaveBeenCalled();
  });

  test('clears both backend and Supabase sessions on logout', async () => {
    mocks.httpClient.post.mockResolvedValue({ mensaje: 'Sesión cerrada correctamente.' });
    mocks.supabaseAuth.signOut.mockResolvedValue({ error: null });

    await expect(authApi.logout()).resolves.toEqual({ mensaje: 'Sesión cerrada correctamente.' });
    expect(mocks.httpClient.post).toHaveBeenCalledWith('/auth/logout');
    expect(mocks.supabaseAuth.signOut).toHaveBeenCalledWith({ scope: 'global' });
  });
});

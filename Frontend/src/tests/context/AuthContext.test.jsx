import { beforeEach, describe, expect, test, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';

const authApi = vi.hoisted(() => ({
  me: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn()
}));

vi.mock('../../api/auth.api.js', () => ({ authApi }));
vi.mock('../../api/httpClient.js', () => ({ setSessionExpiredHandler: vi.fn() }));
// AuthProvider se suscribe a Supabase Auth, pero la app funciona sin Supabase
// configurado (login por email y contraseña). El mock evita depender del .env
// local, que en CI no existe.
vi.mock('../../services/supabaseAuth.js', () => ({
  subscribeToAuthStateChange: vi.fn(() => vi.fn()),
  unsubscribeFromAuthStateChange: vi.fn(),
  signOutGlobal: vi.fn()
}));

import { AuthProvider, useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../utils/roles.js';

function SessionRole() {
  const { role } = useAuth();
  return <p>{role || 'sin-rol'}</p>;
}

function RegisterButton() {
  const { register, role } = useAuth();
  return <button type="button" onClick={() => register({
    email: 'pyme@example.test',
    password: 'secure-password',
    organization: 'Empresa Demo'
  })}>{role || 'sin-rol'}</button>;
}

describe('AuthProvider role hydration', () => {
  beforeEach(() => {
    authApi.me.mockReset();
    authApi.register.mockReset();
    window.sessionStorage.clear();
  });

  test.each([
    ['admin', ROLES.ADMIN],
    ['admin_maestro', ROLES.ADMIN_MASTER],
    ['analista', ROLES.COLLABORATOR],
    ['vendedor', ROLES.CLIENT],
    ['auditor', ROLES.AUDITOR]
  ])('hydrates backend role %s as %s', async (backendRole, expectedRole) => {
    authApi.me.mockResolvedValue({
      data: { user: { id: 'user-id', role: backendRole, rol: backendRole } }
    });

    render(
      <AuthProvider>
        <SessionRole />
      </AuthProvider>
    );

    expect(await screen.findByText(expectedRole)).toBeInTheDocument();
  });

  test('refreshes the active tab from the server when it regains focus', async () => {
    authApi.me
      .mockResolvedValueOnce({ data: { user: { role: 'vendedor' } } })
      .mockResolvedValueOnce({ data: { user: { role: 'analista' } } });

    render(
      <AuthProvider>
        <SessionRole />
      </AuthProvider>
    );

    expect(await screen.findByText(ROLES.CLIENT)).toBeInTheDocument();
    act(() => window.dispatchEvent(new Event('focus')));

    await waitFor(() => expect(screen.getByText(ROLES.COLLABORATOR)).toBeInTheDocument());
    expect(authApi.me).toHaveBeenCalledTimes(2);
  });

  test('refreshes from another tab session-change signal', async () => {
    authApi.me
      .mockResolvedValueOnce({ data: { user: { role: 'admin' } } })
      .mockResolvedValueOnce({ data: { user: { role: 'auditor' } } });

    render(
      <AuthProvider>
        <SessionRole />
      </AuthProvider>
    );

    expect(await screen.findByText(ROLES.ADMIN)).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'mitis-auth-session-change',
        newValue: 'changed'
      }));
    });

    await waitFor(() => expect(screen.getByText(ROLES.AUDITOR)).toBeInTheDocument());
    expect(authApi.me).toHaveBeenCalledTimes(2);
  });

  test('persists and authenticates a new backend registration immediately', async () => {
    authApi.me.mockRejectedValue(Object.assign(new Error('No session'), { status: 401 }));
    authApi.register.mockResolvedValue({
      ok: true,
      user: { id: 'new-user-id', email: 'pyme@example.test', role: 'pyme' }
    });

    render(
      <AuthProvider>
        <RegisterButton />
      </AuthProvider>
    );

    await screen.findByText('sin-rol');
    await act(async () => screen.getByRole('button').click());

    await waitFor(() => {
      expect(screen.getByRole('button')).toHaveTextContent(ROLES.PYME);
      expect(JSON.parse(window.sessionStorage.getItem('mitis.user'))).toMatchObject({
        id: 'new-user-id',
        role: ROLES.PYME
      });
    });
  });
});

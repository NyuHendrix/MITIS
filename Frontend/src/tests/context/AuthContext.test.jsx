import { beforeEach, describe, expect, test, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';

const authApi = vi.hoisted(() => ({
  me: vi.fn(),
  login: vi.fn(),
  logout: vi.fn()
}));

vi.mock('../../api/auth.api.js', () => ({ authApi }));
vi.mock('../../api/httpClient.js', () => ({ setSessionExpiredHandler: vi.fn() }));

import { AuthProvider, useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../utils/roles.js';

function SessionRole() {
  const { role } = useAuth();
  return <p>{role || 'sin-rol'}</p>;
}

describe('AuthProvider role hydration', () => {
  beforeEach(() => {
    authApi.me.mockReset();
    window.sessionStorage.clear();
  });

  test.each([
    ['admin', ROLES.ADMIN],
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
});

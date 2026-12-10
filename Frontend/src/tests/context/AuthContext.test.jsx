import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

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
});

import { describe, expect, test, vi } from 'vitest';

vi.mock('../../config/env.js', () => ({ default: { useMocks: true } }));

import { authApi, demoAdminCredentials } from '../../api/auth.api.js';

describe('authApi demo admin', () => {
  test('permite iniciar sesión con las credenciales demo de administrador', async () => {
    const result = await authApi.login(demoAdminCredentials);

    expect(result.user).toMatchObject({
      email: demoAdminCredentials.email,
      role: 'admin'
    });
    expect(result.user).not.toHaveProperty('password');
  });

  test('rechaza credenciales incorrectas', async () => {
    await expect(authApi.login({
      ...demoAdminCredentials,
      password: 'incorrecta'
    })).rejects.toThrow('Correo o contraseña incorrectos.');
  });
});

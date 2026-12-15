import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const register = vi.hoisted(() => vi.fn());

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ register })
}));
vi.mock('../../services/supabaseAuth.js', () => ({
  beginGoogleOAuth: vi.fn(),
  clearSupabaseOAuthSession: vi.fn(),
  getSupabaseClient: vi.fn()
}));
vi.mock('../../api/auth.api.js', () => ({
  authApi: { googleRegister: vi.fn() }
}));

import RegisterPage from '../../pages/public/RegisterPage.jsx';

describe('RegisterPage email registration', () => {
  beforeEach(() => {
    register.mockReset();
    window.sessionStorage.clear();
  });

  test('creates an email account and opens its client dashboard', async () => {
    register.mockResolvedValue({
      id: 'new-user-id',
      email: 'owner@example.test',
      role: 'pyme'
    });

    render(
      <MemoryRouter initialEntries={['/registro']}>
        <Routes>
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/panel/cliente" element={<h1>Dashboard listo</h1>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Owner Name' } });
    fireEvent.change(screen.getByLabelText('Correo profesional'), { target: { value: 'owner@example.test' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Secure123!' } });
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), { target: { value: 'Secure123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Continuar a tu negocio/ }));

    fireEvent.change(screen.getByLabelText('Nombre del negocio'), { target: { value: 'Owner Business' } });
    fireEvent.click(screen.getByRole('button', { name: /^Continuar/ }));
    fireEvent.click(screen.getByLabelText(/acepto los Términos/));
    fireEvent.click(screen.getByLabelText(/acepto la Política/));
    fireEvent.click(screen.getByRole('button', { name: /Crear mi cuenta/ }));

    expect(await screen.findByRole('heading', { name: 'Dashboard listo' })).toBeInTheDocument();
    expect(register).toHaveBeenCalledWith(expect.objectContaining({
      email: 'owner@example.test',
      password: 'Secure123!',
      organization: 'Owner Business',
      terms: true,
      privacy: true
    }));
  });
});

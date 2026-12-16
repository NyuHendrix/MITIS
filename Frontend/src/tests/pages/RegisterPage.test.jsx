import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const register = vi.hoisted(() => vi.fn());
const turnstileState = vi.hoisted(() => ({ siteKey: '' }));

vi.mock('../../config/env.js', () => ({
  default: {
    apiUrl: 'http://localhost:3000/api/v1',
    paymentsApiUrl: 'http://localhost:3000/api',
    paypalClientId: '',
    supabaseUrl: '',
    supabaseAnonKey: '',
    get turnstileSiteKey() {
      return turnstileState.siteKey;
    },
    useMocks: false
  }
}));
vi.mock('../../components/auth/TurnstileWidget.jsx', () => ({
  default: ({ onToken, onError, action = 'register' }) => (
    <>
      <button type="button" data-action={action} onClick={() => onToken('cf-test-token')}>
        Resolver Turnstile
      </button>
      <button type="button" onClick={() => onError?.()}>
        Falló Turnstile
      </button>
    </>
  )
}));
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

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={['/registro']}>
      <Routes>
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/panel/cliente" element={<h1>Dashboard listo</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

function completeEmailSteps() {
  fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Owner Name' } });
  fireEvent.change(screen.getByLabelText('Correo profesional'), { target: { value: 'owner@example.test' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Secure123!' } });
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), { target: { value: 'Secure123!' } });
  fireEvent.click(screen.getByRole('button', { name: /Continuar a tu negocio/ }));

  fireEvent.change(screen.getByLabelText('Nombre del negocio'), { target: { value: 'Owner Business' } });
  fireEvent.click(screen.getByRole('button', { name: /^Continuar/ }));
  fireEvent.click(screen.getByLabelText(/acepto los Términos/));
  fireEvent.click(screen.getByLabelText(/acepto la Política/));
}

describe('RegisterPage email registration', () => {
  beforeEach(() => {
    register.mockReset();
    turnstileState.siteKey = '';
    window.sessionStorage.clear();
  });

  test('creates an email account and opens its client dashboard', async () => {
    register.mockResolvedValue({
      id: 'new-user-id',
      email: 'owner@example.test',
      role: 'pyme'
    });

    renderRegisterPage();
    completeEmailSteps();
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

  test('blocks the signup until Turnstile is solved and sends the token', async () => {
    turnstileState.siteKey = 'site-key-test';
    register.mockResolvedValue({
      id: 'new-user-id',
      email: 'owner@example.test',
      role: 'pyme'
    });

    renderRegisterPage();
    completeEmailSteps();

    expect(screen.getByRole('button', { name: 'Resolver Turnstile' })).toHaveAttribute('data-action', 'register');

    fireEvent.click(screen.getByRole('button', { name: /Crear mi cuenta/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Completa la verificación de seguridad para crear tu cuenta.');
    expect(register).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Resolver Turnstile' }));
    fireEvent.click(screen.getByRole('button', { name: /Crear mi cuenta/ }));

    expect(await screen.findByRole('heading', { name: 'Dashboard listo' })).toBeInTheDocument();
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ turnstileToken: 'cf-test-token' }));
  });

  test('shows a visible alert when the Turnstile widget fails and hides it once a token arrives', () => {
    turnstileState.siteKey = 'site-key-test';

    renderRegisterPage();
    completeEmailSteps();

    fireEvent.click(screen.getByRole('button', { name: 'Falló Turnstile' }));
    expect(screen.getByRole('alert'))
      .toHaveTextContent('No pudimos cargar la verificación de seguridad. Revisa tu conexión y recarga la página.');
    expect(register).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Resolver Turnstile' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

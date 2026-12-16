import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../../pages/public/LoginPage.jsx';
import RegisterPage from '../../pages/public/RegisterPage.jsx';

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ login: vi.fn() })
}));
vi.mock('../../context/ToastContext.jsx', () => ({
  useToast: () => ({ notify: vi.fn() })
}));
vi.mock('../../components/ShinyText.jsx', () => ({
  default: ({ text }) => <span>{text}</span>
}));

beforeEach(() => {
  const entries = new Map();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => entries.set(key, String(value)),
      removeItem: (key) => entries.delete(key)
    }
  });
});

function LegalPage() {
  return <Link to="/registro">Volver al registro</Link>;
}

describe('authentication form drafts', () => {
  // `user.type` escribe carácter por carácter sobre seis campos en jsdom; el margen
  // por defecto (5 s) se agota cuando la suite completa corre en paralelo.
  test('restores registration progress after navigating to a legal document without storing passwords', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/registro']}>
        <Routes>
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/terminos" element={<LegalPage />} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByPlaceholderText('Ana Vargas'), 'Ana Vargas');
    await user.type(screen.getByPlaceholderText('ana@cafecentral.cr'), 'ana@example.com');
    await user.type(screen.getByPlaceholderText('Mínimo 8 caracteres'), 'Seguro123!');
    await user.type(screen.getByPlaceholderText('Repite tu contraseña'), 'Seguro123!');
    await user.click(screen.getByRole('button', { name: /Continuar a tu negocio/ }));
    await user.type(screen.getByPlaceholderText('Café Central S.A.'), 'Café Central');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    await user.click(screen.getByRole('checkbox', { name: /He leído y acepto los Términos/ }));
    await user.click(screen.getByRole('link', { name: /Términos y condiciones/ }));
    const savedBeforeNavigation = JSON.parse(window.localStorage.getItem('mitis-auth-draft:register'));
    expect(savedBeforeNavigation.step).toBe(3);
    expect(savedBeforeNavigation.form.fullName).toBe('Ana Vargas');
    expect(savedBeforeNavigation.form.email).toBe('ana@example.com');
    expect(savedBeforeNavigation.form).not.toHaveProperty('password');
    expect(savedBeforeNavigation.form).not.toHaveProperty('confirmation');
    await user.click(screen.getByRole('link', { name: 'Volver al registro' }));

    const savedAfterReturn = JSON.parse(window.localStorage.getItem('mitis-auth-draft:register'));
    expect(savedAfterReturn.form.fullName).toBe('Ana Vargas');
    expect(screen.getByText('Tus datos te pertenecen')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /He leído y acepto los Términos/ })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByDisplayValue('Café Central')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(screen.getByDisplayValue('Ana Vargas')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ana@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Mínimo 8 caracteres')).toHaveValue('');

    const savedDraft = JSON.parse(window.localStorage.getItem('mitis-auth-draft:register'));
    expect(savedDraft.step).toBe(1);
    expect(savedDraft.form).not.toHaveProperty('password');
    expect(savedDraft.form).not.toHaveProperty('confirmation');
  }, 20000);

  test('restores the login email but never persists the password', async () => {
    const user = userEvent.setup();
    const view = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Correo'), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'Seguro123!');

    const savedDraft = JSON.parse(window.localStorage.getItem('mitis-auth-draft:login'));
    expect(savedDraft).toEqual({ email: 'ana@example.com' });

    view.unmount();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Correo')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('');
  });
});

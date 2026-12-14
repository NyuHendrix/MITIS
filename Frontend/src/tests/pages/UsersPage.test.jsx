import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { usersApi } = vi.hoisted(() => ({
  usersApi: { list: vi.fn(), updateRole: vi.fn() }
}));

vi.mock('../../api/users.api.js', () => ({ usersApi }));
vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { id: 'master-id', role: 'admin_maestro' } })
}));

import UsersPage from '../../pages/admin/UsersPage.jsx';

describe('UsersPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('ordena cuentas dinámicas por rol sin mostrar datos personales', async () => {
    usersApi.list.mockResolvedValue([
      { id: 'collaborator-id', role: 'analista', accountNumber: 1 },
      { id: 'client-id', role: 'pyme', accountNumber: 2 },
      { id: 'admin-id', role: 'admin', accountNumber: 3 }
    ]);

    render(<UsersPage />);

    const firstAccount = await screen.findByText('Cuenta 03');
    const secondAccount = screen.getByText('Cuenta 02');
    const thirdAccount = screen.getByText('Cuenta 01');

    expect(within(firstAccount.parentElement).getByText('Administrador', { selector: 'span' })).toBeInTheDocument();
    expect(within(secondAccount.parentElement).getByText('Cliente (PYME)', { selector: 'span' })).toBeInTheDocument();
    expect(within(thirdAccount.parentElement).getByText('Colaborador', { selector: 'span' })).toBeInTheDocument();
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
    expect(usersApi.list).toHaveBeenCalledOnce();
  });

  test('el maestro puede guardar un cambio de rol autorizado', async () => {
    usersApi.list.mockResolvedValue([{ id: 'client-id', role: 'pyme', accountNumber: 1 }]);
    usersApi.updateRole.mockResolvedValue({ id: 'client-id', role: 'auditor' });

    render(<UsersPage />);
    await screen.findByText('Cuenta 01');
    fireEvent.change(screen.getByLabelText('Rol para cuenta 1'), { target: { value: 'auditor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol de cuenta 1' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Se actualizó el rol de la cuenta 01.');
    expect(usersApi.updateRole).toHaveBeenCalledWith('client-id', 'auditor');
  });
});

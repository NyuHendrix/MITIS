import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../../api/admin.api.js', () => ({
  adminApi: { summary: vi.fn() }
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { fullName: 'Admin de prueba' } })
}));

vi.mock('../../components/MagicBento.jsx', () => ({
  default: ({ items }) => (
    <main>
      {items.map((item) => <div key={item.id}>{item.content}</div>)}
    </main>
  )
}));

import { adminApi } from '../../api/admin.api.js';
import AdminDashboardPage from '../../pages/dashboard/AdminDashboardPage.jsx';

describe('AdminDashboardPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('muestra las métricas devueltas por el backend', async () => {
    adminApi.summary.mockResolvedValue({
      registeredCompanies: 2,
      breidyCalls: 4,
      csvLoads: 3,
      activeAutomations: 1,
      totalAutomations: 2
    });

    render(<AdminDashboardPage />);

    expect(await screen.findByText('2', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('4', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('3', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(adminApi.summary).toHaveBeenCalledOnce();
  });

  test('expone errores de API sin presentar cifras ficticias', async () => {
    adminApi.summary.mockRejectedValue(new Error('API no disponible'));

    render(<AdminDashboardPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('API no disponible');
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.queryByText('142')).not.toBeInTheDocument();
  });
});

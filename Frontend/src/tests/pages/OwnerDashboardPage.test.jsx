import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../../api/metrics.api.js', () => ({
  metricsApi: {
    summary: vi.fn(),
    trend: vi.fn(),
    channelShare: vi.fn()
  }
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ role: 'pyme', user: { fullName: 'Ana Perez' } })
}));

import { metricsApi } from '../../api/metrics.api.js';
import OwnerDashboardPage from '../../pages/dashboard/OwnerDashboardPage.jsx';

describe('OwnerDashboardPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('muestra el resumen y los indicadores principales', async () => {
    metricsApi.summary.mockResolvedValue({
      totalSales: 125000,
      avgTicket: 12500,
      grossMargin: 32,
      topProduct: { name: 'Café', share: 40 },
      costCoverage: { missingCurrent: 2 },
      deltas: { totalSales: 8.5, avgTicket: -1.2, grossMargin: 3 }
    });
    metricsApi.trend.mockResolvedValue([
      { mes: 'Jul', ventas: 80000 },
      { mes: 'Ago', ventas: 125000 }
    ]);
    metricsApi.channelShare.mockResolvedValue([
      { name: 'Tienda', value: 70 },
      { name: 'Online', value: 30 }
    ]);

    render(<MemoryRouter><OwnerDashboardPage /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Hola, Ana' })).toBeInTheDocument();
    // El encabezado es estático; las métricas llegan después de resolver la carga asíncrona.
    expect(await screen.findByText('Café')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('Ventas del mes')).toBeInTheDocument();
    expect(screen.getByText(/3,0 pts vs\. mes anterior/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Evolución de ventas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Canales de venta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Conversar con Breidy/ })).toHaveAttribute('href', '/breidy');
    expect(screen.getByRole('link', { name: /Ver reportes/ })).toHaveAttribute('href', '/reportes');
  });

  test('muestra el estado inicial cuando no existen ventas', async () => {
    metricsApi.summary.mockResolvedValue({
      totalSales: 0,
      avgTicket: 0,
      grossMargin: null,
      topProduct: null,
      costCoverage: { missingCurrent: 0 }
    });
    metricsApi.trend.mockResolvedValue([]);
    metricsApi.channelShare.mockResolvedValue([]);

    render(<MemoryRouter><OwnerDashboardPage /></MemoryRouter>);

    expect(await screen.findByText('Empieza por registrar tus ventas')).toBeInTheDocument();
    expect(screen.getByText('Aquí verás la evolución de tus ventas.')).toBeInTheDocument();
    expect(screen.getByText('Tus canales aparecerán aquí al registrar ventas.')).toBeInTheDocument();
  });

  test('no sustituye errores de la API por métricas de demostración', async () => {
    metricsApi.summary.mockRejectedValue(new Error('API no disponible'));
    metricsApi.trend.mockRejectedValue(new Error('API no disponible'));
    metricsApi.channelShare.mockRejectedValue(new Error('API no disponible'));

    render(<MemoryRouter><OwnerDashboardPage /></MemoryRouter>);

    expect(await screen.findByRole('alert')).toHaveTextContent('API no disponible');
    expect(screen.getAllByText('—')).toHaveLength(3);
    expect(screen.getByText('Aún sin datos')).toBeInTheDocument();
    expect(screen.queryByText('Café torrefacto 500 g')).not.toBeInTheDocument();
    expect(screen.queryByText('Estás viendo datos de demostración.')).not.toBeInTheDocument();
  });
});

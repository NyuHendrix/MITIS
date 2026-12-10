import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../../api/integrations.api.js', () => ({
  integrationsApi: {
    taxpayer: vi.fn(),
    dollarRate: vi.fn(),
    dollarHistory: vi.fn(),
    euroRate: vi.fn(),
    exemption: vi.fn(),
    cabys: vi.fn(),
    currencyRates: vi.fn()
  }
}));

vi.mock('../../components/GlassIcons.jsx', () => ({
  default: ({ items }) => (
    <div>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-label={item.label}
          aria-pressed={item.pressed}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}));

import { integrationsApi } from '../../api/integrations.api.js';
import HaciendaPage from '../../pages/integrations/HaciendaPage.jsx';

describe('HaciendaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    integrationsApi.currencyRates.mockResolvedValue({
      baseCode: 'USD',
      rates: { USD: 1, CRC: 500, EUR: 0.9 },
      updatedAt: '2026-12-10T00:00:00Z',
      stale: false
    });
  });

  test('presenta el convertidor universal y carga las tasas de mercado', async () => {
    render(<HaciendaPage />);

    expect(screen.getByRole('heading', { name: 'Tu dinero, en cualquier moneda.' })).toBeInTheDocument();
    expect(await screen.findByText('3', { exact: true })).toBeInTheDocument();
    expect(integrationsApi.currencyRates).toHaveBeenCalledWith('USD', false);
  });

  test('incluye la calculadora y bloquea divisiones entre cero', async () => {
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('tab', { name: 'Calculadora' }));
    fireEvent.change(screen.getByLabelText('Primer valor'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Segundo valor'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Calcular resultado' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No es posible dividir entre cero.');
  });

  test('mantiene disponibles las consultas de Hacienda', () => {
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Consultas Hacienda' }));
    expect(within(screen.getByRole('group', { name: 'Servicios disponibles' })).getAllByRole('button')).toHaveLength(6);
    expect(screen.getByRole('heading', { name: 'Consultas de Hacienda' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contribuyente' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('permite consultar el tipo de cambio sin parámetros y muestra el resultado', async () => {
    integrationsApi.dollarRate.mockResolvedValue({ compra: 500, venta: 510 });
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Consultas Hacienda' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dólar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Consultar servicio' }));

    await waitFor(() => expect(integrationsApi.dollarRate).toHaveBeenCalledOnce());
    expect(await screen.findByText(/"compra": 500/)).toBeInTheDocument();
  });

  test('permite buscar CABYS por código', async () => {
    integrationsApi.cabys.mockResolvedValue({ descripcion: 'Servicio de prueba' });
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Consultas Hacienda' }));
    fireEvent.click(screen.getByRole('button', { name: 'Catálogo CABYS' }));
    fireEvent.change(screen.getByLabelText('Buscar por'), { target: { value: 'codigo' } });
    fireEvent.change(screen.getByLabelText('Código CABYS'), { target: { value: '2132100000100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Consultar servicio' }));

    await waitFor(() => expect(integrationsApi.cabys).toHaveBeenCalledWith({ codigo: '2132100000100' }));
  });
});

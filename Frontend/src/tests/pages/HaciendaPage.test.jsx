import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../../api/integrations.api.js', () => ({
  integrationsApi: {
    taxpayer: vi.fn(),
    dollarRate: vi.fn(),
    dollarHistory: vi.fn(),
    euroRate: vi.fn(),
    exemption: vi.fn(),
    cabys: vi.fn()
  }
}));

import { integrationsApi } from '../../api/integrations.api.js';
import HaciendaPage from '../../pages/integrations/HaciendaPage.jsx';

describe('HaciendaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('presenta los seis servicios desde una sola interfaz', () => {
    render(<HaciendaPage />);

    expect(screen.getAllByRole('tab')).toHaveLength(6);
    expect(screen.getByRole('heading', { name: 'Consultas de Hacienda' })).toBeInTheDocument();
  });

  test('permite consultar el tipo de cambio sin parámetros y muestra el resultado', async () => {
    integrationsApi.dollarRate.mockResolvedValue({ compra: 500, venta: 510 });
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('tab', { name: /Dólar/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Consultar servicio' }));

    await waitFor(() => expect(integrationsApi.dollarRate).toHaveBeenCalledOnce());
    expect(await screen.findByText(/"compra": 500/)).toBeInTheDocument();
  });

  test('permite buscar CABYS por código', async () => {
    integrationsApi.cabys.mockResolvedValue({ descripcion: 'Servicio de prueba' });
    render(<HaciendaPage />);

    fireEvent.click(screen.getByRole('tab', { name: /Catálogo CABYS/ }));
    fireEvent.change(screen.getByLabelText('Buscar por'), { target: { value: 'codigo' } });
    fireEvent.change(screen.getByLabelText('Código CABYS'), { target: { value: '2132100000100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Consultar servicio' }));

    await waitFor(() => expect(integrationsApi.cabys).toHaveBeenCalledWith({ codigo: '2132100000100' }));
  });
});

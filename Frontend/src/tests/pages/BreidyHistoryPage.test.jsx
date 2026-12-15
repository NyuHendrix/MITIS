import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { executions } = vi.hoisted(() => ({ executions: vi.fn() }));
vi.mock('../../api/agents.api.js', () => ({ agentsApi: { executions } }));

import BreidyHistoryPage from '../../pages/breidy/BreidyHistoryPage.jsx';

describe('BreidyHistoryPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('muestra las ejecuciones devueltas por la bitácora', async () => {
    executions.mockResolvedValue([
      {
        id: '1',
        entrada_resumen: 'breidy:interpretar',
        resultado: 'correcto',
        duracion_ms: 42,
        fecha: '2026-12-01T10:00:00Z'
      }
    ]);

    render(<MemoryRouter><BreidyHistoryPage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Historial de Breidy' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('breidy:interpretar')).toBeInTheDocument());
    expect(executions).toHaveBeenCalledWith('breidy', { limit: 50 });
    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('42 ms')).toBeInTheDocument();
  });

  test('muestra un mensaje cuando no hay consultas registradas', async () => {
    executions.mockResolvedValue([]);

    render(<MemoryRouter><BreidyHistoryPage /></MemoryRouter>);

    await waitFor(() => expect(screen.getByText(/aún no registra consultas/i)).toBeInTheDocument());
  });
});
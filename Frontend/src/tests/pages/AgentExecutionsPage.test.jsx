import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { allExecutions } = vi.hoisted(() => ({ allExecutions: vi.fn() }));
vi.mock('../../api/agents.api.js', () => ({ agentsApi: { allExecutions } }));

import AgentExecutionsPage from '../../pages/auditor/AgentExecutionsPage.jsx';

describe('AgentExecutionsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('lista las ejecuciones reales y permite inspeccionar cada una', async () => {
    allExecutions.mockResolvedValue([
      {
        id: 'e1',
        agente: 'breidy',
        agente_nombre: 'Breidy',
        entrada_resumen: 'breidy:interpretar',
        salida_resumen: 'Ejecución completada.',
        resultado: 'correcto',
        duracion_ms: 120,
        fecha: '2026-12-01T10:00:00Z'
      }
    ]);

    render(<AgentExecutionsPage />);

    await waitFor(() => expect(screen.getByText('Breidy')).toBeInTheDocument());
    expect(allExecutions).toHaveBeenCalledWith({ limit: 50 });
    expect(screen.getByText('breidy:interpretar · Ejecución completada.')).toBeInTheDocument();
    expect(screen.getAllByText('Completado').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Inspeccionar Breidy' }));
    expect(screen.getByText(/breidy · 120 ms/)).toBeInTheDocument();
  });

  test('muestra el error del backend cuando falla la consulta', async () => {
    allExecutions.mockRejectedValue(new Error('Sin permiso.'));

    render(<AgentExecutionsPage />);

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Sin permiso.'));
  });
});
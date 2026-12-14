import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../../api/agents.api.js', () => ({
  agentsApi: { list: vi.fn() }
}));

vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ role: 'pyme' })
}));

import { agentsApi } from '../../api/agents.api.js';
import OwnerDashboardPage from '../../pages/dashboard/OwnerDashboardPage.jsx';

describe('OwnerDashboardPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('muestra el catálogo conectado y limita la apertura según el rol', async () => {
    agentsApi.list.mockResolvedValue([
      { codigo: 'breidy', nombre: 'Breidy', proposito: 'Responde consultas.', roles_permitidos: ['pyme'] },
      { codigo: 'cumplimiento', nombre: 'Cumplimiento', proposito: 'Protege datos.', roles_permitidos: ['admin', 'auditor'] }
    ]);

    render(<MemoryRouter><OwnerDashboardPage /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Centro de agentes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Breidy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cumplimiento' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /No disponible para este rol/ })).toBeDisabled();
  });

  test('filtra los agentes cargados por búsqueda sin depender de datos precargados', async () => {
    agentsApi.list.mockResolvedValue([
      { codigo: 'breidy', nombre: 'Breidy', proposito: 'Responde consultas.', roles_permitidos: ['pyme'] },
      { codigo: 'cumplimiento', nombre: 'Cumplimiento', proposito: 'Protege datos.', roles_permitidos: ['pyme'] }
    ]);

    render(<MemoryRouter><OwnerDashboardPage /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Centro de agentes' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar agente por función o tarea' }), {
      target: { value: 'protege' }
    });

    expect(screen.getByRole('heading', { name: 'Cumplimiento' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Breidy' })).not.toBeInTheDocument();
  });
});

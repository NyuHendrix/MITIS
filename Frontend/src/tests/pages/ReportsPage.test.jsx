import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('../../context/AuthContext.jsx', () => ({ useAuth }));

import ReportsPage from '../../pages/reports/ReportsPage.jsx';

describe('ReportsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  test('el auditor puede consultar reportes pero no iniciar su generación', () => {
    useAuth.mockReturnValue({ role: 'auditor' });

    render(<MemoryRouter><ReportsPage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Reportes' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Generar reporte/ })).not.toBeInTheDocument();
  });
});

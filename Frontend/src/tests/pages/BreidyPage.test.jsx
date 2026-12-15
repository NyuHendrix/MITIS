import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { run } = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock('../../api/agents.api.js', () => ({ agentsApi: { run } }));
vi.mock('../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { organization: 'Pymes del Valle' } })
}));
vi.mock('../../components/Silk.jsx', () => ({ default: () => <div data-testid="silk" /> }));
vi.mock('../../components/FoldText.jsx', () => ({ default: ({ text }) => <span>{text}</span> }));
vi.mock('../../components/ElectricBorder.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));

import BreidyPage from '../../pages/breidy/BreidyPage.jsx';

function renderPage() {
  return render(<MemoryRouter><BreidyPage /></MemoryRouter>);
}

describe('BreidyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    run.mockResolvedValue({ ia: { respuesta: 'El margen verificado es 32%.' }, margen: 32 });
  });

  test('presenta el asistente, la organización y los selectores de modo', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByRole('heading', { name: 'Chat con Breidy' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Habla con Breidy' })).toBeInTheDocument();
    expect(screen.getByText('Pymes del Valle')).toBeInTheDocument();
    expect(screen.getByTestId('silk')).toBeInTheDocument();

    const executive = screen.getByRole('button', { name: 'Modo Ejecutivo' });
    await user.click(executive);
    expect(executive).toHaveAttribute('aria-pressed', 'true');

    const sources = screen.getByRole('button', { name: 'CONTEXTO Y FUENTES' });
    await user.click(sources);
    expect(sources).toHaveAttribute('aria-expanded', 'false');
  });

  test('envía una consulta real y permite comenzar una nueva', async () => {
    const user = userEvent.setup();
    renderPage();

    const input = screen.getByRole('textbox', { name: 'Pregunta para Breidy' });
    await user.type(input, '¿Cuál es mi margen?');
    await user.click(screen.getByRole('button', { name: 'Enviar pregunta' }));

    await waitFor(() => expect(screen.getByText('El margen verificado es 32%.')).toBeInTheDocument());
    expect(run).toHaveBeenCalledWith('breidy', { pregunta: '¿Cuál es mi margen?', modo: 'analitico' }, 'interpretar');
    expect(input).toHaveValue('');
    expect(screen.getByText('Ver cadena de evidencia')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Modo Evidencia' }));
    expect(screen.queryByText('Ver cadena de evidencia')).not.toBeInTheDocument();
    expect(screen.queryByText('Ver datos y validaciones')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nueva consulta' }));
    expect(screen.getByRole('heading', { name: 'Habla con Breidy' })).toBeInTheDocument();
  });

  test('envía el modo ejecutivo seleccionado por el usuario', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Modo Ejecutivo' }));
    await user.type(screen.getByRole('textbox', { name: 'Pregunta para Breidy' }), 'Resume mis ventas');
    await user.click(screen.getByRole('button', { name: 'Enviar pregunta' }));

    await waitFor(() => expect(run).toHaveBeenCalledWith(
      'breidy',
      { pregunta: 'Resume mis ventas', modo: 'ejecutivo' },
      'interpretar'
    ));
  });

  test('ejecuta las sugerencias rápidas', async () => {
    const user = userEvent.setup();
    renderPage();

    const suggestions = screen.getAllByRole('button', { name: /Margen por producto/ });
    await user.click(suggestions[0]);

    await waitFor(() => expect(run).toHaveBeenCalledWith(
      'breidy',
      { pregunta: '¿Cuál es el margen por producto de este mes?', modo: 'analitico' },
      'interpretar'
    ));
  });
});

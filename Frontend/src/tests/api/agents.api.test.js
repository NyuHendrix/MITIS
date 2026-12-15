import { beforeEach, describe, expect, test, vi } from 'vitest';

const { get, post, patch } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('../../api/httpClient.js', () => ({ default: { get, post, patch } }));

import { agentsApi } from '../../api/agents.api.js';

describe('agentsApi', () => {
  beforeEach(() => vi.clearAllMocks());

  test('consulta la lista de agentes en /agentes', async () => {
    get.mockResolvedValue({ data: [{ codigo: 'breidy' }] });
    await expect(agentsApi.list()).resolves.toEqual([{ codigo: 'breidy' }]);
    expect(get).toHaveBeenCalledWith('/agentes');
  });

  test('ejecuta un agente en /agentes/ejecutar', async () => {
    post.mockResolvedValue({ data: { resultado: {} } });
    await agentsApi.run('breidy', { pregunta: 'margen' }, 'interpretar');
    expect(post).toHaveBeenCalledWith('/agentes/ejecutar', {
      agente: 'breidy',
      accion: 'interpretar',
      parametros: { pregunta: 'margen' }
    });
  });

  test('consulta el historial de un agente en /agentes/:codigo/ejecuciones', async () => {
    get.mockResolvedValue({ data: [] });
    await agentsApi.executions('breidy', { limit: 50 });
    expect(get).toHaveBeenCalledWith('/agentes/breidy/ejecuciones', { params: { limit: 50 } });
  });

  test('consulta todas las ejecuciones en /agentes/ejecuciones', async () => {
    get.mockResolvedValue({ data: [] });
    await agentsApi.allExecutions({ resultado: 'error' });
    expect(get).toHaveBeenCalledWith('/agentes/ejecuciones', { params: { resultado: 'error' } });
  });

  test('consulta consumo mensual y actualiza el proveedor de IA', async () => {
    get.mockResolvedValue({ data: { plan: { codigo: 'esencial' } } });
    patch.mockResolvedValue({ data: { proveedores: [] } });
    await agentsApi.usage();
    await agentsApi.updateModel('openai', { activo: false });
    expect(get).toHaveBeenCalledWith('/agentes/consumo');
    expect(patch).toHaveBeenCalledWith('/agentes/modelos/openai', { activo: false });
  });

  test('envía solicitudes de capacidad adicional al backend', async () => {
    post.mockResolvedValue({ data: { estado: 'pendiente' } });
    await agentsApi.requestTokens({ proveedor: 'openai', tokens: 1000, motivo: 'Aumento de actividad mensual.' });
    expect(post).toHaveBeenCalledWith('/agentes/solicitudes-tokens', {
      proveedor: 'openai',
      tokens: 1000,
      motivo: 'Aumento de actividad mensual.',
    });
  });
});
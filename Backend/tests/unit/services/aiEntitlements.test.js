jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const db = require('../../../src/config/db');
const entitlements = require('../../../src/services/ia/entitlements');
const { runWithContext } = require('../../../src/services/ia/requestContext');

const context = { organizacionId: 'org-1', usuarioId: 'user-1', rol: 'pyme' };

function createTransactionClient({ used = '100', reserved = '0', extra = '0' } = {}) {
  const client = {
    query: jest.fn(async (sql) => {
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
      if (sql.includes('SELECT plan_codigo')) return { rows: [{ plan_codigo: 'profesional' }] };
      if (sql.includes('SELECT l.tokens_mensuales')) {
        return { rows: [{ tokens_mensuales: '500000', activo: true }] };
      }
      if (sql.includes('SELECT periodo_inicio')) {
        return { rows: [{
          periodo_inicio: '2026-12-01',
          tokens_utilizados: used,
          tokens_reservados: reserved,
          tokens_extra: extra,
        }] };
      }
      return { rows: [] };
    }),
    release: jest.fn(),
  };
  db.getClient.mockResolvedValue(client);
  return client;
}

describe('Límites de consumo de IA', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('reserva tokens bajo transacción y conserva la organización autenticada', async () => {
    const client = createTransactionClient();

    const result = await runWithContext(context, () => entitlements.reserveTokens('openai', 1200));

    expect(result).toMatchObject({
      organizationId: 'org-1',
      provider: 'openai',
      reservedTokens: 1200,
    });
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('SET tokens_reservados = tokens_reservados + $4'),
      ['org-1', 'openai', '2026-12-01', 1200]
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalled();
  });

  test('bloquea la reserva que supera el cupo antes de llamar al proveedor', async () => {
    const client = createTransactionClient({ used: '499000' });

    await expect(runWithContext(context, () => entitlements.reserveTokens('openai', 1500)))
      .rejects.toMatchObject({ code: 'AI_QUOTA_EXCEEDED', status: 429 });

    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes('tokens_reservados = tokens_reservados +')))
      .toBe(false);
    expect(client.release).toHaveBeenCalled();
  });

  test('rechaza Kimi/Groq/OpenRouter hasta que tengan límites aprobados', async () => {
    await expect(runWithContext(context, () => entitlements.reserveTokens('kimi', 100)))
      .rejects.toMatchObject({ code: 'AI_PROVIDER_QUOTA_UNCONFIGURED', status: 403 });

    expect(db.getClient).not.toHaveBeenCalled();
  });
});

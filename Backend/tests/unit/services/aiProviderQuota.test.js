jest.mock('../../../src/config/env', () => ({
  aiProvider: 'openai',
  aiApiKey: 'test-key',
  aiKeys: { openai: 'test-key' },
  aiModels: {},
  aiVisionModels: {},
  aiModel: 'test-model',
  aiVisionModel: '',
  aiImageModel: '',
}));
jest.mock('../../../src/services/ia/entitlements', () => ({
  reserveTokens: jest.fn(),
  settleTokens: jest.fn(),
  releaseTokens: jest.fn(),
  resolveProvider: jest.fn(),
}));
jest.mock('../../../src/services/ia/requestContext', () => ({
  getContext: jest.fn(() => ({ organizacionId: 'org-1', usuarioId: 'user-1', rol: 'pyme' })),
}));

const entitlements = require('../../../src/services/ia/entitlements');
const { chatCompletion } = require('../../../src/services/ia/provider');

describe('Cuota durante la generación del proveedor', () => {
  const previousFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    global.fetch = previousFetch;
  });

  test('no envía la solicitud externa si la reserva supera el límite', async () => {
    const quotaError = Object.assign(new Error('Se alcanzó el límite mensual.'), {
      code: 'AI_QUOTA_EXCEEDED',
      status: 429,
    });
    entitlements.reserveTokens.mockRejectedValue(quotaError);
    global.fetch = jest.fn();

    await expect(chatCompletion([{ role: 'user', content: 'Hola' }], { proveedor: 'openai' }))
      .rejects.toBe(quotaError);

    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('registra el uso devuelto por el proveedor y no el máximo reservado', async () => {
    entitlements.reserveTokens.mockResolvedValue({
      organizationId: 'org-1',
      provider: 'openai',
      period: '2026-12-01',
      reservedTokens: 520,
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Listo.' } }],
        usage: { prompt_tokens: 2, completion_tokens: 3, total_tokens: 5 },
      }),
    });

    await expect(chatCompletion([{ role: 'user', content: 'Hola' }], {
      proveedor: 'openai',
      maxTokens: 512,
    })).resolves.toBe('Listo.');

    expect(entitlements.settleTokens).toHaveBeenCalledWith(expect.any(Object), 5);
  });
});

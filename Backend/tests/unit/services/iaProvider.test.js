jest.mock('../../../src/config/env', () => ({
  aiProvider: 'groq',
  aiModel: '',
  aiApiKey: 'test-key',
}));

const env = require('../../../src/config/env');
const { chatCompletion } = require('../../../src/services/ia/provider');

describe('Proveedor de IA', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    env.aiProvider = 'groq';
    env.aiModel = '';
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('usa 512 tokens por defecto y respeta solicitudes menores', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'respuesta' } }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'corta' } }] }),
      });

    await chatCompletion([{ role: 'user', content: 'resumen' }]);
    await chatCompletion([{ role: 'user', content: 'resumen' }], { maxTokens: 128 });

    expect(JSON.parse(global.fetch.mock.calls[0][1].body).max_tokens).toBe(512);
    expect(JSON.parse(global.fetch.mock.calls[1][1].body).max_tokens).toBe(128);
  });

  test('envía completions al endpoint Kimi con su modelo predeterminado', async () => {
    env.aiProvider = 'kimi';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Resumen verificado.' } }] }),
    });

    await expect(chatCompletion([{ role: 'user', content: 'resumen' }])).resolves.toBe('Resumen verificado.');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.moonshot.ai/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-key' }),
        body: expect.stringContaining('"model":"kimi-k3.1-pro"'),
      })
    );
  });
});

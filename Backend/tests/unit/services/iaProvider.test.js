jest.mock('../../../src/config/env', () => ({
  aiProvider: 'groq',
  aiModel: '',
  aiApiKey: 'test-key',
}));

const { chatCompletion } = require('../../../src/services/ia/provider');

describe('Proveedor de IA', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('limita la generación a 256 tokens y permite solicitudes menores', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'respuesta' } }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'corta' } }] }),
      });

    await chatCompletion([{ role: 'user', content: 'resumen' }], { maxTokens: 1000 });
    await chatCompletion([{ role: 'user', content: 'resumen' }], { maxTokens: 128 });

    expect(JSON.parse(global.fetch.mock.calls[0][1].body).max_tokens).toBe(256);
    expect(JSON.parse(global.fetch.mock.calls[1][1].body).max_tokens).toBe(128);
  });
});

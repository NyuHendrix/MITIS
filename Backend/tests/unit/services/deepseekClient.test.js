const env = require('../../../src/config/env');
const { requireDeepSeekConfig, chatCompletion } = require('../../../src/services/deepseekClient');

describe('deepseekClient', () => {
  const originalKey = env.deepseek.apiKey;

  afterEach(() => {
    env.deepseek.apiKey = originalKey;
    jest.restoreAllMocks();
  });

  test('requireDeepSeekConfig throws when DEEPSEEK_API_KEY is missing', () => {
    env.deepseek.apiKey = '';
    expect(() => requireDeepSeekConfig()).toThrow('DEEPSEEK_API_KEY');
  });

  test('chatCompletion calls DeepSeek API with shared config', async () => {
    env.deepseek.apiKey = 'test-key';
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        model: 'deepseek-chat',
        choices: [{ message: { content: 'Análisis listo' } }],
        usage: { total_tokens: 42 },
      }),
    });

    const res = await chatCompletion({
      messages: [{ role: 'user', content: 'Hola' }],
    });

    expect(res.content).toBe('Análisis listo');
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.deepseek.com/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer test-key' }),
      })
    );
  });
});

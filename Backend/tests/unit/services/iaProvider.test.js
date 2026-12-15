jest.mock('../../../src/config/env', () => ({
  aiProvider: 'groq',
  aiModel: '',
  aiApiKey: 'test-key',
}));

const env = require('../../../src/config/env');
const { runWithContext } = require('../../../src/services/ia/requestContext');
const {
  chatCompletion,
  visionCompletion,
  generarImagen,
  disponibleVision,
  disponibleImagen,
  extraerJson,
  estadoCapacidades,
} = require('../../../src/services/ia/provider');

describe('Proveedor de IA', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    env.aiProvider = 'groq';
    env.aiModel = '';
    env.aiApiKey = 'test-key';
    env.aiVisionModel = '';
    env.aiImageModel = '';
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

    await runWithContext({ rol: 'admin_maestro' }, () => chatCompletion([{ role: 'user', content: 'resumen' }]));
    await runWithContext({ rol: 'admin_maestro' }, () => chatCompletion([{ role: 'user', content: 'resumen' }], { maxTokens: 128 }));

    expect(JSON.parse(global.fetch.mock.calls[0][1].body).max_tokens).toBe(512);
    expect(JSON.parse(global.fetch.mock.calls[1][1].body).max_tokens).toBe(128);
  });

  test('envía completions al endpoint Kimi con su modelo predeterminado', async () => {
    env.aiProvider = 'kimi';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Resumen verificado.' } }] }),
    });

    await expect(runWithContext({ rol: 'admin_maestro' }, () => chatCompletion([{ role: 'user', content: 'resumen' }])))
      .resolves.toBe('Resumen verificado.');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.moonshot.ai/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-key' }),
        body: expect.stringContaining('"model":"kimi-k3.1-pro"'),
      })
    );
  });

  test('adapta solicitudes al endpoint de mensajes de Claude', async () => {
    env.aiProvider = 'anthropic';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ type: 'text', text: 'Respuesta Claude.' }],
        usage: { input_tokens: 4, output_tokens: 3 },
      }),
    });

    await expect(runWithContext({ rol: 'admin_maestro' }, () => chatCompletion([
      { role: 'system', content: 'Responde breve.' },
      { role: 'user', content: 'Hola.' },
    ]))).resolves.toBe('Respuesta Claude.');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-api-key': 'test-key',
          'anthropic-version': '2023-06-01',
        }),
        body: expect.stringContaining('"max_tokens":512'),
      })
    );
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.system).toBe('Responde breve.');
    expect(body.messages).toEqual([{ role: 'user', content: 'Hola.' }]);
  });

  test('envía imágenes en base64 al modelo de visión del proveedor', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"emisor":"Demo"}' } }] }),
    });

    await expect(runWithContext({ rol: 'admin_maestro' }, () => visionCompletion({
      prompt: 'Extrae la factura.',
      imagenes: [{ base64: 'QUJD', tipo: 'image/png' }],
    }))).resolves.toBe('{"emisor":"Demo"}');

    const [url, opciones] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(opciones.body);
    expect(body.model).toBe('meta-llama/llama-4-scout-17b-16e-instruct');
    expect(body.messages[0].content).toEqual([
      { type: 'text', text: 'Extrae la factura.' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,QUJD' } },
    ]);
  });

  test('informa indisponibilidad de visión cuando falta clave o modelo', async () => {
    expect(await disponibleVision()).toBe(true);

    env.aiProvider = 'kimi';
    expect(await disponibleVision()).toBe(false);

    env.aiProvider = 'groq';
    env.aiApiKey = '';
    expect(await disponibleVision()).toBe(false);
  });

  test('genera imágenes solo cuando hay modelo de imagen configurado', async () => {
    expect(await disponibleImagen()).toBe(false);
    await expect(runWithContext({ rol: 'admin_maestro' }, () => generarImagen('gráfico de ventas')))
      .rejects.toMatchObject({ status: 503 });

    env.aiImageModel = 'img-demo';
    expect(await disponibleImagen()).toBe(true);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ b64_json: 'aW1h' }] }),
    });

    await expect(runWithContext({ rol: 'admin_maestro' }, () => generarImagen('gráfico de ventas'))).resolves.toEqual({
      proveedor: 'groq',
      modelo: 'img-demo',
      b64_json: 'aW1h',
      url: null,
    });
    expect(global.fetch.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/images/generations');
  });

  test('extrae JSON aunque venga envuelto en bloque markdown', () => {
    expect(extraerJson('```json\n{"total": 10}\n```')).toEqual({ total: 10 });
    expect(() => extraerJson('sin json')).toThrow('El modelo no devolvió un objeto JSON válido.');
  });

  test('describe las capacidades del proveedor activo', () => {
    expect(estadoCapacidades()).toEqual({
      proveedor: 'groq',
      configurado: true,
      modeloChat: 'openai/gpt-oss-120b',
      modeloVision: 'meta-llama/llama-4-scout-17b-16e-instruct',
      modeloImagen: null,
    });
  });
});

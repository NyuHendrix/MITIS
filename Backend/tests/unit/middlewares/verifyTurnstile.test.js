const verifyTurnstile = require('../../../src/middlewares/verifyTurnstile');
const env = require('../../../src/config/env');

const originalSecret = env.turnstileSecretKey;
const originalNodeEnv = env.nodeEnv;
const originalFetch = global.fetch;

function buildResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

function buildRequest(body = {}, ip = '203.0.113.10') {
  return { body, ip };
}

describe('middleware verifyTurnstile', () => {
  let fetchMock;
  let consoleErrorSpy;

  beforeEach(() => {
    env.turnstileSecretKey = 'turnstile-secret-test';
    env.nodeEnv = 'test';
    fetchMock = jest.fn();
    global.fetch = fetchMock;
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  afterAll(() => {
    env.turnstileSecretKey = originalSecret;
    env.nodeEnv = originalNodeEnv;
    global.fetch = originalFetch;
  });

  test('omite la verificación en desarrollo/test cuando no hay secret configurado', async () => {
    env.turnstileSecretKey = '';

    const next = jest.fn();
    await verifyTurnstile(buildRequest({}), buildResponse(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('falla cerrado en producción cuando falta el secret', async () => {
    env.turnstileSecretKey = '';
    env.nodeEnv = 'production';

    const res = buildResponse();
    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: 'token' }), res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({ mensaje: 'Verificación anti-bot no configurada.' });
    expect(next).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('rechaza con 400 cuando falta el token', async () => {
    const res = buildResponse();
    const next = jest.fn();
    await verifyTurnstile(buildRequest({}), res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ mensaje: 'Completa la verificación de seguridad (Turnstile).' });
    expect(next).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('rechaza con 400 cuando el token no es texto o llega vacío', async () => {
    const invalidTokens = [null, ['token'], { token: 'x' }, '   '];
    const results = await Promise.all(invalidTokens.map(async (turnstileToken) => {
      const res = buildResponse();
      const next = jest.fn();
      await verifyTurnstile(buildRequest({ turnstileToken }), res, next);
      return { res, next };
    }));

    results.forEach(({ res, next }) => {
      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('rechaza con 400 un token de más de 4096 caracteres', async () => {
    const res = buildResponse();
    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: 'a'.repeat(4097) }), res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('recorta el token y envía secret, response y remoteip a Cloudflare', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });

    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: '  token-con-espacios  ' }, '198.51.100.7'), buildResponse(), next);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(options.method).toBe('POST');

    const params = new URLSearchParams(options.body);
    expect(params.get('secret')).toBe('turnstile-secret-test');
    expect(params.get('response')).toBe('token-con-espacios');
    expect(params.get('remoteip')).toBe('198.51.100.7');
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('no envía remoteip cuando el request no tiene IP', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });

    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: 'token' }, null), buildResponse(), next);

    const params = new URLSearchParams(fetchMock.mock.calls[0][1].body);
    expect(params.has('remoteip')).toBe(false);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('responde 403 cuando Cloudflare no valida el token', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }) });

    const res = buildResponse();
    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: 'token-expirado' }), res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ mensaje: 'Verificación de seguridad inválida o expirada.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('responde 503 cuando Cloudflare no responde o la petición falla', async () => {
    fetchMock.mockRejectedValue(new Error('The operation was aborted due to timeout'));

    const res = buildResponse();
    const next = jest.fn();
    await verifyTurnstile(buildRequest({ turnstileToken: 'token' }), res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      mensaje: 'No pudimos verificar la seguridad de la solicitud. Inténtalo de nuevo en unos minutos.',
    });
    expect(next).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});

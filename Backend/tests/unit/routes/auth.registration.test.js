jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));
jest.mock('../../../src/utils/passwordHash', () => ({
  comparePassword: jest.fn(),
  DUMMY_PASSWORD_HASH: 'unused',
  hashPassword: jest.fn().mockResolvedValue('hashed-password'),
}));

const express = require('express');
const request = require('supertest');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const authRoutes = require('../../../src/routes/auth.routes');

const organizationId = '026fa0e0-3730-4708-a7f9-26266a9bd6c2';
const trialEndsAt = '2026-12-21T17:00:00.000Z';
const originalTurnstileSecret = env.turnstileSecretKey;
const originalNodeEnv = env.nodeEnv;

const basePayload = {
  email: 'pyme@example.test',
  password: 'secure-password',
  fullName: 'Ana Vargas',
  organization: 'Empresa de prueba',
  taxId: '',
  termsAccepted: true,
  privacyAccepted: true,
};

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/auth', authRoutes);
  return app;
}

function buildClient() {
  return {
    query: jest.fn(async (sql) => {
      if (sql.includes('SELECT id_rol FROM roles')) return { rows: [{ id_rol: 3 }] };
      if (sql.includes('INSERT INTO organizaciones')) {
        return { rows: [{
          id: organizationId,
          nombre: 'Empresa de prueba',
          estado_suscripcion: 'trial',
          prueba_hasta: trialEndsAt,
        }] };
      }
      if (sql.includes('INSERT INTO usuarios')) {
        return { rows: [{
          id: '00000000-0000-4000-8000-000000000001',
          organizacion_id: organizationId,
          email: 'pyme@example.test',
          nombre_completo: 'Ana Vargas',
        }] };
      }
      return { rows: [], rowCount: 1 };
    }),
    release: jest.fn(),
  };
}

describe('POST /auth/register', () => {
  let client;
  let app;

  beforeEach(() => {
    env.turnstileSecretKey = '';
    env.nodeEnv = 'test';
    db.query.mockReset();
    db.query.mockResolvedValue({ rows: [{ id: 'opaque-session-id' }] });
    db.getClient.mockReset();
    client = buildClient();
    db.getClient.mockResolvedValue(client);
    app = buildApp();
  });

  afterEach(() => {
    env.turnstileSecretKey = originalTurnstileSecret;
    env.nodeEnv = originalNodeEnv;
    jest.restoreAllMocks();
  });

  test('creates a PYME account with a seven-day trial, not an admin account', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send(basePayload);

    expect(response.status).toBe(201);
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=opaque-session-id');
    expect(response.body.user.role).toBe('pyme');
    expect(response.body.user.fullName).toBe('Ana Vargas');
    expect(response.body.user.organization).toBe('Empresa de prueba');
    expect(response.body.user.subscriptionStatus).toBe('trial');
    expect(response.body.user.trialEndsAt).toBe(trialEndsAt);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("now() + interval '7 days'"),
      ['Empresa de prueba', null, 'esencial', 'mensual']
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('SELECT id_rol FROM roles'),
      ['pyme']
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('nombre_completo'),
      [organizationId, 3, null, 'pyme@example.test', 'hashed-password', 'Ana Vargas']
    );
    expect(client.release).toHaveBeenCalledTimes(1);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO sesiones_activas'),
      [
        '00000000-0000-4000-8000-000000000001',
        organizationId,
        'pyme',
        expect.any(String),
        expect.any(String)
      ]
    );
  });
});

describe('POST /auth/register Turnstile verification', () => {
  let client;
  let app;

  beforeEach(() => {
    env.turnstileSecretKey = 'turnstile-test-secret';
    env.nodeEnv = 'test';
    db.query.mockReset();
    db.query.mockResolvedValue({ rows: [{ id: 'opaque-session-id' }] });
    db.getClient.mockReset();
    client = buildClient();
    app = buildApp();
  });

  afterEach(() => {
    env.turnstileSecretKey = originalTurnstileSecret;
    env.nodeEnv = originalNodeEnv;
    jest.restoreAllMocks();
  });

  test('rejects the signup when the Turnstile token is missing', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send(basePayload);

    expect(response.status).toBe(400);
    expect(response.body.mensaje).toMatch(/Turnstile/);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(db.getClient).not.toHaveBeenCalled();
  });

  test('rejects the signup when Cloudflare flags the token as invalid', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }),
    });

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...basePayload, turnstileToken: 'invalid-token' });

    expect(response.status).toBe(403);
    expect(response.body.mensaje).toMatch(/Verificación de seguridad/);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(db.getClient).not.toHaveBeenCalled();
  });

  test('returns 503 when Cloudflare cannot be reached', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('network down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...basePayload, turnstileToken: 'valid-token' });

    expect(response.status).toBe(503);
    expect(db.getClient).not.toHaveBeenCalled();
  });

  test('creates the account when Cloudflare validates the token', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      json: async () => ({ success: true }),
    });
    db.getClient.mockResolvedValue(client);

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...basePayload, turnstileToken: 'valid-token' });

    expect(response.status).toBe(201);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(options.method).toBe('POST');
    expect(options.body).toContain('secret=turnstile-test-secret');
    expect(options.body).toContain('response=valid-token');
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('fails closed in production when the Turnstile secret is not configured', async () => {
    env.turnstileSecretKey = '';
    env.nodeEnv = 'production';

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send(basePayload);

    expect(response.status).toBe(503);
    expect(db.getClient).not.toHaveBeenCalled();
  });
});

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');
const verifyJWT = require('../../../src/middlewares/verifyJWT');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const productId = '0b516297-77c1-4a81-9a02-ae4a5a1a1eed';
const registrationClient = {
  query: jest.fn(),
  release: jest.fn(),
};

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/v1', routes);

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: 'admin', ...overrides },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

function mockTenantQueries(result) {
  db.query.mockImplementation(async (query, ...params) => {
    if (query.includes('SELECT estado_suscripcion')) {
      return { rows: [{ estado_suscripcion: 'active', prueba_hasta: null }] };
    }
    return typeof result === 'function' ? result(query, ...params) : result;
  });
}

describe('API routes', () => {
  beforeEach(() => {
    db.query.mockReset();
    db.getClient.mockReset();
    registrationClient.query.mockReset();
    registrationClient.release.mockReset();
    env.nodeEnv = 'test';
    env.supabaseUrl = 'https://mitis-test.supabase.co';
    env.supabaseAnonKey = 'test-publishable-key';
  });

  test('protects business routes when the bearer token is missing', async () => {
    const response = await request(app).get('/api/v1/productos');

    expect(response.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('scopes product queries to the organization in the verified token', async () => {
    mockTenantQueries({ rows: [] });

    const response = await request(app)
      .get('/api/v1/productos')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[1][0]).toContain('WHERE organizacion_id = $1');
    expect(db.query.mock.calls[1][1][0]).toBe(organizationId);
  });

  test('allows the auditor role to use read-only product routes', async () => {
    mockTenantQueries({ rows: [] });

    const response = await request(app)
      .get('/api/v1/productos')
      .set('Authorization', `Bearer ${makeToken({ rol: 'auditor' })}`);

    expect(response.status).toBe(200);
  });

  test('scopes ERP module summaries to the organization', async () => {
    mockTenantQueries({ rows: [{ modulo: 'crm', registros: 3 }] });

    const response = await request(app)
      .get('/api/v1/erp/resumen')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[1][1]).toEqual([organizationId]);
    expect(db.query.mock.calls[1][0]).toContain('WHERE organizacion_id = $1');
  });

  test('returns real admin metrics and counts only organizations with active admin accounts', async () => {
    mockTenantQueries({
      rows: [{
        registered_companies: 2,
        breidy_calls: 4,
        csv_loads: 3,
        active_automations: 1,
        total_automations: 2,
      }],
    });

    const response = await request(app)
      .get('/api/v1/admin/summary')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      registeredCompanies: 2,
      breidyCalls: 4,
      csvLoads: 3,
      activeAutomations: 1,
      totalAutomations: 2,
    });
    expect(db.query.mock.calls[1][0]).toContain("r.codigo IN ('admin', 'pyme', 'vendedor')");
    expect(db.query.mock.calls[1][0]).toContain('JOIN public.usuarios AS u');
    expect(db.query.mock.calls[1][1]).toEqual([organizationId, false]);
  });

  test('returns platform-wide admin metrics for the master administrator', async () => {
    mockTenantQueries({
      rows: [{
        registered_companies: 8,
        breidy_calls: 20,
        csv_loads: 12,
        active_automations: 4,
        total_automations: 6,
      }],
    });

    const response = await request(app)
      .get('/api/v1/admin/summary')
      .set('Authorization', `Bearer ${makeToken({ rol: 'admin_maestro' })}`);

    expect(response.status).toBe(200);
    expect(response.body.registeredCompanies).toBe(8);
    expect(db.query.mock.calls[0][0]).toContain('$2::boolean OR b.organizacion_id = $1');
    expect(db.query.mock.calls[0][1]).toEqual([organizationId, true]);
  });

  test('restricts platform registration metrics to admins', async () => {
    mockTenantQueries({ rows: [] });
    const response = await request(app)
      .get('/api/v1/admin/summary')
      .set('Authorization', `Bearer ${makeToken({ rol: 'analista' })}`);

    expect(response.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });

  test('scopes and exposes the configured report CRON jobs', async () => {
    mockTenantQueries({
      rows: [{ codigo: 'reportes_15_dias', activo: true, hora_utc: '08:00:00' }],
    });

    const response = await request(app)
      .get('/api/v1/erp/cron')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[1][1]).toEqual([organizationId]);
    expect(db.query.mock.calls[1][0]).toContain('FROM erp_cron_configuracion');
  });

  test('stores the effective unit price and known product cost on a sale', async () => {
    mockTenantQueries({
      rows: [{ id: 'sale-id', precio_total: '240.00', precio_unitario: '120.00' }],
    });

    const response = await request(app)
      .post('/api/v1/ventas')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({
        producto_id: productId,
        cantidad: 2,
        precio_total: 240,
        origen: 'manual',
      });

    expect(response.status).toBe(201);
    expect(db.query.mock.calls[1][0]).toContain('round($6::numeric / $5, 2), p.costo_unitario');
    expect(db.query.mock.calls[1][1]).toEqual([
      organizationId,
      productId,
      userId,
      null,
      2,
      240,
      'manual',
    ]);
  });

  test('rejects product updates from roles without admin permission', async () => {
    mockTenantQueries({ rows: [] });
    const response = await request(app)
      .patch(`/api/v1/productos/${productId}`)
      .set('Authorization', `Bearer ${makeToken({ rol: 'analista' })}`)
      .send({ nombre: 'Nuevo nombre' });

    expect(response.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });

  test('login verifies the password and returns no password hash', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    db.query
      .mockResolvedValueOnce({
        rows: [{
          id: userId,
          organizacion_id: organizationId,
          email: 'admin@example.com',
          password_hash: passwordHash,
          rol: 'admin',
        }],
      })
      // crearSesion: inactivar sesiones previas, borrar expiradas, insertar nueva
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'opaque-session-id' }] });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ADMIN@example.com', password: 'correct-password' });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('admin@example.com');
    expect(response.body.user.password_hash).toBeUndefined();
    expect(db.query.mock.calls[0][0]).toContain('JOIN roles r ON r.id_rol = u.id_rol');
    expect(jwt.verify(response.body.token, env.jwtSecret).organizacion_id).toBe(organizationId);
  });

  test('login sets a browser-session cookie without persistent expiration', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    db.query
      .mockResolvedValueOnce({
        rows: [{
          id: userId,
          organizacion_id: organizationId,
          email: 'admin@example.com',
          password_hash: passwordHash,
          rol: 'admin',
        }],
      })
      // crearSesion: inactivar sesiones previas
      .mockResolvedValueOnce({ rows: [] })
      // crearSesion: borrar expiradas
      .mockResolvedValueOnce({ rows: [] })
      // crearSesion: insertar nueva sesión
      .mockResolvedValueOnce({ rows: [{ id: 'opaque-session-id' }] });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password: 'correct-password' });

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=opaque-session-id');
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(response.headers['set-cookie'][0]).not.toMatch(/;\s*(?:Max-Age|Expires)=/i);
  });

  test('production sessions use secure cross-origin cookies for a separate frontend and API', async () => {
    const previousNodeEnv = env.nodeEnv;
    const previousTurnstileSecret = env.turnstileSecretKey;
    const previousFetch = global.fetch;
    env.nodeEnv = 'production';
    env.turnstileSecretKey = 'turnstile-secret-test';
    // En producción Turnstile falla cerrado sin secret; simulamos una verificación válida.
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    const passwordHash = await bcrypt.hash('correct-password', 4);
    db.query
      .mockResolvedValueOnce({
        rows: [{
          id: userId,
          organizacion_id: organizationId,
          email: 'admin@example.com',
          password_hash: passwordHash,
          rol: 'admin',
        }],
      })
      // crearSesion: inactivar sesiones previas, borrar expiradas, insertar nueva
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 'opaque-session-id' }] });

    try {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'correct-password',
          turnstileToken: 'test-turnstile-token',
        });

      expect(response.status).toBe(200);
      expect(response.headers['set-cookie'][0]).toContain('__Host-mitis-session=opaque-session-id');
      expect(response.headers['set-cookie'][0]).toContain('Secure');
      expect(response.headers['set-cookie'][0]).toContain('SameSite=None');
    } finally {
      env.nodeEnv = previousNodeEnv;
      env.turnstileSecretKey = previousTurnstileSecret;
      global.fetch = previousFetch;
    }
  });

  test('explicit logout invalidates the server session and clears the browser cookie', async () => {
    const sessionId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb015';
    db.query.mockImplementation((query) => {
      if (query.includes('SELECT s.usuario_id')) {
        return Promise.resolve({
          rows: [{
            usuario_id: userId,
            organizacion_id: organizationId,
            rol: 'admin',
            expira_en: new Date(Date.now() + 60_000),
            activa: true,
          }],
        });
      }
      return Promise.resolve({ rows: [] });
    });

    const response = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', `mitis-session=${sessionId}`);

    expect(response.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      'UPDATE sesiones_activas SET activa = false WHERE id = $1',
      [sessionId]
    );
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=;');
    expect(response.headers['set-cookie'][0]).toMatch(/;\s*Expires=/i);
  });

  test('resolves an active cookie session using the user current database role', async () => {
    const sessionId = 'opaque-session-id-that-is-long-enough-123456';
    db.query.mockResolvedValue({
      rows: [{
        usuario_id: userId,
        organizacion_id: organizationId,
        rol: 'vendedor',
        expira_en: new Date(Date.now() + 60_000),
        activa: true,
      }],
    });

    const resolved = await verifyJWT.resolveSession({
      cookies: { 'mitis-session': sessionId },
      headers: { 'user-agent': 'test-agent' },
      ip: '127.0.0.1',
    });

    expect(resolved).toMatchObject({ id: userId, organizacion_id: organizationId, rol: 'vendedor' });
    expect(db.query.mock.calls[0][0]).toContain('JOIN roles r ON r.id_rol = u.id_rol');
    expect(db.query.mock.calls[0][0]).toContain('u.activo = true');
  });

  test('Google login verifies Supabase identity, links an existing account, and issues the Express session', async () => {
    const supabaseUserId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb012';
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: supabaseUserId,
        email: 'admin@example.com',
        email_confirmed_at: '2026-12-01T10:00:00Z',
        app_metadata: { provider: 'google', providers: ['google'] },
      }),
    });
    db.query
      .mockResolvedValueOnce({
        rows: [{
          id: userId,
          organizacion_id: organizationId,
          email: 'admin@example.com',
          auth_user_id: null,
          rol: 'admin',
        }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: userId, organizacion_id: organizationId, email: 'admin@example.com' }],
      })
      // crearSesion: inactivar sesiones previas
      .mockResolvedValueOnce({ rows: [] })
      // crearSesion: borrar expiradas
      .mockResolvedValueOnce({ rows: [] })
      // crearSesion: insertar nueva sesión
      .mockResolvedValueOnce({ rows: [{ id: 'opaque-session-id' }] });

    const response = await request(app)
      .post('/api/v1/auth/oauth/google')
      .send({ accessToken: 'a-valid-supabase-access-token-value' });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: userId, email: 'admin@example.com', role: 'admin' });
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=opaque-session-id');
    expect(fetch).toHaveBeenCalledWith(
      'https://mitis-test.supabase.co/auth/v1/user',
      expect.objectContaining({
        headers: expect.objectContaining({ apikey: 'test-publishable-key' }),
      })
    );
    expect(db.query.mock.calls[1][1]).toEqual([supabaseUserId, userId]);
    fetch.mockRestore();
  });

  test('Google registration creates the local tenant and links its Supabase Auth user', async () => {
    const supabaseUserId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb013';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: supabaseUserId,
        email: 'google@example.com',
        email_confirmed_at: '2026-12-01T10:00:00Z',
        app_metadata: { provider: 'google', providers: ['google'] },
      }),
    });
    db.getClient.mockResolvedValue(registrationClient);
    registrationClient.query.mockImplementation((query) => {
      if (query.includes('SELECT id_rol FROM roles')) return { rows: [{ id_rol: 1 }] };
      if (query.includes('INSERT INTO organizaciones')) {
        return { rows: [{
          id: organizationId,
          estado_suscripcion: 'trial',
          prueba_hasta: '2026-12-21T17:00:00.000Z',
        }] };
      }
      if (query.includes('INSERT INTO usuarios')) {
        return { rows: [{ id: userId, organizacion_id: organizationId, email: 'google@example.com' }] };
      }
      return { rows: [] };
    });
    db.query.mockResolvedValue({ rows: [{ id: 'opaque-session-id' }] });

    const response = await request(app)
      .post('/api/v1/auth/oauth/google/register')
      .send({
        accessToken: 'a-valid-supabase-access-token-value',
        organization: 'Café Central',
        termsAccepted: true,
        privacyAccepted: true,
      });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe('google@example.com');
    const insert = registrationClient.query.mock.calls.find(([query]) => query.includes('INSERT INTO usuarios'));
    expect(insert[1][2]).toBe(supabaseUserId);
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=opaque-session-id');
    jest.restoreAllMocks();
  });

  test('Google login rejects unverified identities', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb014',
        email: 'new@example.com',
        email_confirmed_at: null,
        app_metadata: { provider: 'google', providers: ['google'] },
      }),
    });

    const response = await request(app)
      .post('/api/v1/auth/oauth/google')
      .send({ accessToken: 'a-valid-supabase-access-token-value' });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('GOOGLE_IDENTITY_UNVERIFIED');
    expect(db.query).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test('Google login redirects verified users without a local profile to registration', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb015',
        email: 'new@example.com',
        email_confirmed_at: '2026-12-01T10:00:00Z',
        app_metadata: { provider: 'google', providers: ['google'] },
      }),
    });
    db.query.mockResolvedValue({ rows: [] });

    const response = await request(app)
      .post('/api/v1/auth/oauth/google')
      .send({ accessToken: 'a-valid-supabase-access-token-value' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('REGISTRATION_REQUIRED');
    expect(db.getClient).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test('registers a new organization and records required and optional consents atomically', async () => {
    db.getClient.mockResolvedValue(registrationClient);
    db.query.mockResolvedValue({ rows: [{ id: 'opaque-session-id' }] });
    registrationClient.query.mockImplementation((query) => {
      if (query.includes('SELECT id_rol FROM roles')) return { rows: [{ id_rol: 1 }] };
      if (query.includes('INSERT INTO organizaciones')) {
        return { rows: [{
          id: organizationId,
          estado_suscripcion: 'trial',
          prueba_hasta: '2026-12-21T17:00:00.000Z',
        }] };
      }
      if (query.includes('INSERT INTO usuarios')) {
        return { rows: [{ id: userId, organizacion_id: organizationId, email: 'new@example.com' }] };
      }
      return { rows: [] };
    });

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'NEW@example.com',
        password: 'strong-pass-123',
        organization: 'Café Central',
        termsAccepted: true,
        privacyAccepted: true,
        aiRecommendations: false,
        monthlyReport: true,
      });

    expect(response.status).toBe(201);
    expect(response.headers['set-cookie'][0]).toContain('mitis-session=opaque-session-id');
    expect(response.body.user).toMatchObject({
      id: userId,
      email: 'new@example.com',
      role: 'pyme',
      organizacion_id: organizationId,
      subscriptionStatus: 'trial',
      trialEndsAt: '2026-12-21T17:00:00.000Z',
    });
    expect(registrationClient.query).toHaveBeenCalledWith('BEGIN');
    expect(registrationClient.query).toHaveBeenCalledWith('COMMIT');
    expect(registrationClient.query).not.toHaveBeenCalledWith('ROLLBACK');
    const consentCalls = registrationClient.query.mock.calls.filter(([query]) =>
      query.includes('INSERT INTO consentimientos')
    );
    expect(consentCalls.map(([, params]) => [params[2], params[5]])).toEqual([
      ['terms', true],
      ['privacy', true],
      ['ai_recommendations', false],
      ['monthly_report', true],
    ]);
    expect(registrationClient.release).toHaveBeenCalledTimes(1);
  });

  test('requires acceptance of both legal documents before creating an account', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'new@example.com',
        password: 'strong-pass-123',
        organization: 'Café Central',
        termsAccepted: true,
        privacyAccepted: false,
      });

    expect(response.status).toBe(400);
    expect(db.getClient).not.toHaveBeenCalled();
  });
});

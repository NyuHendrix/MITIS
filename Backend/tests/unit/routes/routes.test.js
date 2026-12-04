jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const productId = '0b516297-77c1-4a81-9a02-ae4a5a1a1eed';
const registrationClient = {
  query: jest.fn(),
  release: jest.fn(),
};

const app = express();
app.use(express.json());
app.use('/api/v1', routes);

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: 'admin', ...overrides },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('API routes', () => {
  beforeEach(() => {
    db.query.mockReset();
    db.getClient.mockReset();
    registrationClient.query.mockReset();
    registrationClient.release.mockReset();
  });

  test('protects business routes when the bearer token is missing', async () => {
    const response = await request(app).get('/api/v1/productos');

    expect(response.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('scopes product queries to the organization in the verified token', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const response = await request(app)
      .get('/api/v1/productos')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[0][0]).toContain('WHERE organizacion_id = $1');
    expect(db.query.mock.calls[0][1][0]).toBe(organizationId);
  });

  test('allows the auditor role to use read-only product routes', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const response = await request(app)
      .get('/api/v1/productos')
      .set('Authorization', `Bearer ${makeToken({ rol: 'auditor' })}`);

    expect(response.status).toBe(200);
  });

  test('scopes ERP module summaries to the organization', async () => {
    db.query.mockResolvedValue({ rows: [{ modulo: 'crm', registros: 3 }] });

    const response = await request(app)
      .get('/api/v1/erp/resumen')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[0][1]).toEqual([organizationId]);
    expect(db.query.mock.calls[0][0]).toContain('WHERE organizacion_id = $1');
  });

  test('scopes and exposes the configured report CRON jobs', async () => {
    db.query.mockResolvedValue({
      rows: [{ codigo: 'reportes_15_dias', activo: true, hora_utc: '08:00:00' }],
    });

    const response = await request(app)
      .get('/api/v1/erp/cron')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[0][1]).toEqual([organizationId]);
    expect(db.query.mock.calls[0][0]).toContain('FROM erp_cron_configuracion');
  });

  test('stores the effective unit price and known product cost on a sale', async () => {
    db.query.mockResolvedValue({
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
    expect(db.query.mock.calls[0][0]).toContain('round($6::numeric / $5, 2), p.costo_unitario');
    expect(db.query.mock.calls[0][1]).toEqual([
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
    const response = await request(app)
      .patch(`/api/v1/productos/${productId}`)
      .set('Authorization', `Bearer ${makeToken({ rol: 'analista' })}`)
      .send({ nombre: 'Nuevo nombre' });

    expect(response.status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('login verifies the password and returns no password hash', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 4);
    db.query.mockResolvedValue({
      rows: [{
        id: userId,
        organizacion_id: organizationId,
        email: 'admin@example.com',
        password_hash: passwordHash,
        rol: 'admin',
      }],
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ADMIN@example.com', password: 'correct-password' });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('admin@example.com');
    expect(response.body.user.password_hash).toBeUndefined();
    expect(db.query.mock.calls[0][0]).toContain('JOIN roles r ON r.id_rol = u.id_rol');
    expect(jwt.verify(response.body.token, env.jwtSecret).organizacion_id).toBe(organizationId);
  });

  test('registers a new organization and records required and optional consents atomically', async () => {
    db.getClient.mockResolvedValue(registrationClient);
    registrationClient.query.mockImplementation((query) => {
      if (query.includes('SELECT id_rol FROM roles')) return { rows: [{ id_rol: 1 }] };
      if (query.includes('INSERT INTO organizaciones')) return { rows: [{ id: organizationId }] };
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
    expect(response.body.user).toMatchObject({
      id: userId,
      email: 'new@example.com',
      role: 'admin',
      organizacion_id: organizationId,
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

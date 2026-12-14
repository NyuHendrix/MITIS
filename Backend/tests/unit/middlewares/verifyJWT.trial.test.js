jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const verifyJWT = require('../../../src/middlewares/verifyJWT');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const app = express();

app.get('/api/v1/business', verifyJWT, (req, res) => res.sendStatus(204));
app.get('/api/v1/auth/me', verifyJWT, (req, res) => res.json({ role: req.usuario.rol }));
app.get('/api/v1/payments/stripe/checkout', verifyJWT, (req, res) => res.sendStatus(204));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({ message: 'Internal server error' });
});

function token(role) {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: role },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('verifyJWT trial enforcement', () => {
  beforeEach(() => db.query.mockReset());

  test('blocks business endpoints after the seven-day trial ends', async () => {
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'expired', prueba_hasta: '2026-01-01T00:00:00Z' }] }
        : { rows: [], rowCount: 1 }
    ));

    const response = await request(app)
      .get('/api/v1/business')
      .set('Authorization', `Bearer ${token('pyme')}`);

    expect(response.status).toBe(402);
    expect(response.body.code).toBe('TRIAL_EXPIRED');
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  test('preserves session and checkout routes after trial expiry', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'expired' }] });

    const session = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token('pyme')}`);
    const checkout = await request(app)
      .get('/api/v1/payments/stripe/checkout')
      .set('Authorization', `Bearer ${token('pyme')}`);

    expect(session.status).toBe(200);
    expect(checkout.status).toBe(204);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('does not apply organization trial limits to the global admin maestro', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'expired' }] });

    const response = await request(app)
      .get('/api/v1/business')
      .set('Authorization', `Bearer ${token('admin_maestro')}`);

    expect(response.status).toBe(204);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('surfaces subscription database errors as server errors instead of invalid credentials', async () => {
    db.query.mockRejectedValue(new Error('database unavailable'));

    const response = await request(app)
      .get('/api/v1/business')
      .set('Authorization', `Bearer ${token('pyme')}`);

    expect(response.status).toBe(500);
  });
});

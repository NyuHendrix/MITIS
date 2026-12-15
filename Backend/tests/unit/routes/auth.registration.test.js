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
const authRoutes = require('../../../src/routes/auth.routes');

const organizationId = '026fa0e0-3730-4708-a7f9-26266a9bd6c2';
const trialEndsAt = '2026-12-21T17:00:00.000Z';

describe('POST /auth/register', () => {
  let client;

  beforeEach(() => {
    db.query.mockReset();
    db.query.mockResolvedValue({ rows: [{ id: 'opaque-session-id' }] });
    client = {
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
    db.getClient.mockResolvedValue(client);
  });

  test('creates a PYME account with a seven-day trial, not an admin account', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/v1/auth', authRoutes);

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'pyme@example.test',
        password: 'secure-password',
        fullName: 'Ana Vargas',
        organization: 'Empresa de prueba',
        taxId: '',
        termsAccepted: true,
        privacyAccepted: true,
      });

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

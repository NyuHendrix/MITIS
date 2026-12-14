jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const app = express();
app.use(express.json());
app.use('/api/v1', routes);

function token() {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: 'admin' },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('Preferencias de consentimiento', () => {
  beforeEach(() => {
    db.query.mockReset();
    db.getClient.mockReset();
  });

  test('devuelve los consentimientos del usuario autenticado, tomando el registro más reciente', async () => {
    db.query.mockResolvedValue({
      rows: [
        { tipo: 'ai_recommendations', otorgado: false, fecha_revocacion: new Date() },
        { tipo: 'ai_recommendations', otorgado: true, fecha_revocacion: null },
        { tipo: 'monthly_report', otorgado: true, fecha_revocacion: null },
      ],
    });

    const response = await request(app)
      .get('/api/v1/consentimientos/mios')
      .set('Authorization', `Bearer ${token()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ai_recommendations: false, monthly_report: true });
    expect(db.query.mock.calls[0][1]).toEqual([organizationId, userId]);
    expect(db.query.mock.calls[0][0]).toContain('usuario_id = $2');
  });

  test('actualiza preferencias en una transacción, sin modificar consentimientos de otras cuentas', async () => {
    const client = {
      query: jest.fn(async (sql, params) => {
        if (sql.includes('SELECT id FROM usuarios')) return { rows: [{ id: userId }] };
        if (sql.includes('SELECT id, otorgado, fecha_revocacion')) {
          return params[2] === 'monthly_report'
            ? { rows: [{ id: 'monthly-consent-id', otorgado: true, fecha_revocacion: null }] }
            : { rows: [] };
        }
        return { rows: [] };
      }),
      release: jest.fn(),
    };
    db.getClient.mockResolvedValue(client);

    const response = await request(app)
      .put('/api/v1/consentimientos/mios')
      .set('Authorization', `Bearer ${token()}`)
      .send({ ai_recommendations: true, monthly_report: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ai_recommendations: true, monthly_report: false });
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO consentimientos'),
      [organizationId, userId, 'ai_recommendations', 'Recomendaciones de Breidy IA']
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE consentimientos'),
      ['monthly-consent-id', organizationId, userId]
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalledTimes(1);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('rechaza preferencias inválidas antes de abrir una transacción', async () => {
    const response = await request(app)
      .put('/api/v1/consentimientos/mios')
      .set('Authorization', `Bearer ${token()}`)
      .send({ ai_recommendations: 'yes', monthly_report: false });

    expect(response.status).toBe(400);
    expect(db.getClient).not.toHaveBeenCalled();
  });
});

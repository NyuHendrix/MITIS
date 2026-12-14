process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-google-workspace-jwt-secret';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes/googleAutomation.routes');
const errorHandler = require('../../../src/middlewares/errorHandler');

const app = express();
app.use(express.json());
app.use('/api/v1/google/automation', routes);
app.use(errorHandler);

const token = jwt.sign({
  id: 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011',
  organizacion_id: '26fa0e0a-3730-4708-a7f9-26266a9bd6c2',
  rol: 'admin',
}, env.jwtSecret, { algorithm: 'HS256', expiresIn: '5m' });

describe('Google Workspace automation routes', () => {
  beforeEach(() => {
    db.query.mockReset();
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [] }
    ));
  });

  test('requires an authenticated MITIS session', async () => {
    const response = await request(app)
      .post('/api/v1/google/automation/sheets/append')
      .send({ spreadsheetId: 'spreadsheet_12345', range: 'A:B', values: [['x']] });

    expect(response.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('validates resource identifiers and rows before looking up Google tokens', async () => {
    const response = await request(app)
      .post('/api/v1/google/automation/sheets/append')
      .set('Authorization', `Bearer ${token}`)
      .send({ spreadsheetId: 'bad id', range: 'A:B', values: [['x']] });

    expect(response.status).toBe(400);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });

  test('returns a clear conflict when an authenticated user has not linked Google', async () => {
    const response = await request(app)
      .post('/api/v1/google/automation/gmail/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ to: 'pagos@example.com', subject: 'Aviso', text: 'Pago pendiente' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('GOOGLE_ACCOUNT_NOT_CONNECTED');
    expect(db.query.mock.calls[1][1]).toEqual(['c0d8c477-8168-4ed1-87e7-e1a5d6eeb011']);
  });

  test('rejects newline injection in email subject headers', async () => {
    const response = await request(app)
      .post('/api/v1/google/automation/gmail/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ to: 'pagos@example.com', subject: 'Aviso\r\nBcc: other@example.com', text: 'Aviso' });

    expect(response.status).toBe(400);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });
});

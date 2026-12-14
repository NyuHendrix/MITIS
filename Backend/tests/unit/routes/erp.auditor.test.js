jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const erpRoutes = require('../../../src/routes/erp.routes');

const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const app = express();
app.use('/api/v1/erp', erpRoutes);

function auditorToken() {
  return jwt.sign(
    {
      id: 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011',
      organizacion_id: organizationId,
      rol: 'auditor',
    },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

test('auditor GET de módulos no escribe configuraciones implícitamente', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('SELECT estado_suscripcion')) {
      return { rows: [{ estado_suscripcion: 'active' }] };
    }
    return { rows: [{ modulo: 'contabilidad', activo: true }] };
  });

  const response = await request(app)
    .get('/api/v1/erp/modulos')
    .set('Authorization', `Bearer ${auditorToken()}`);

  expect(response.status).toBe(200);
  expect(response.body).toEqual([{ modulo: 'contabilidad', activo: true }]);
  expect(db.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO erp_modulos_configuracion'))).toBe(false);
});

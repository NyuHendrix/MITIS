jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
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
app.use('/api/v1', routes);

function token(role = 'admin') {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: role },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('Métricas API', () => {
  beforeEach(() => db.query.mockReset());

  test('calcula resumen desde ventas de la organización autenticada', async () => {
    const queryResults = [
      {
        rows: [{
          ventas_actuales: '1000',
          ventas_anteriores: '800',
          cantidad_actual: '4',
          cantidad_anterior: '4',
          costo_actual: '600',
          costo_anterior: '520',
          costos_faltantes_actual: '0',
          costos_faltantes_anterior: '0',
        }],
      },
      { rows: [{ nombre: 'Producto A', ventas: '600' }] },
    ];
    let resultIndex = 0;
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : queryResults[resultIndex++]
    ));

    const response = await request(app)
      .get('/api/v1/metrics/summary')
      .set('Authorization', `Bearer ${token()}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      totalSales: 1000,
      totalOrders: 4,
      avgTicket: 250,
      topProduct: { name: 'Producto A', share: 60 },
      grossMargin: 40,
      deltas: { totalSales: 25, avgTicket: 25, grossMargin: 5 },
    });
    expect(db.query.mock.calls.every(([, parameters]) => parameters[0] === organizationId)).toBe(true);
    expect(db.query.mock.calls[1][0]).toContain('v.organizacion_id = $1');
  });

  test('retorna tendencia mensual sin inventar margen cuando faltan costos', async () => {
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [{ month: 'Dic', ventas: '900', margen: null }] }
    ));

    const response = await request(app)
      .get('/api/v1/metrics/trend')
      .set('Authorization', `Bearer ${token('vendedor')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ month: 'Dic', ventas: 900, margen: null }]);
  });

  test('deniega roles no autorizados antes de consultar la base', async () => {
    const response = await request(app)
      .get('/api/v1/metrics/channel-share')
      .set('Authorization', `Bearer ${token('unknown')}`);

    expect(response.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });
});

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const { router: paymentRoutes } = require('../../../src/routes/payment.routes');

const usuarioId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizacionId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const ordenId = '7f2e4fd0-5d27-4e8e-9c5f-3c2c8ad0f111';
const app = express();
app.use(express.json());
app.use('/api', paymentRoutes);

function token(rol = 'admin') {
  return jwt.sign(
    { id: usuarioId, organizacion_id: organizacionId, rol },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

// verifyJWT consulta la suscripción salvo en rutas de pago exentas.
function mockActiveTenant(orderRows = []) {
  db.query.mockReset();
  db.query.mockImplementation(async (sql) => (
    sql.includes('SELECT estado_suscripcion')
      ? { rows: [{ estado_suscripcion: 'active', prueba_hasta: null }] }
      : { rows: orderRows }
  ));
}

describe('Órdenes de pago API', () => {
  beforeEach(() => db.query.mockReset());

  test('rechaza la consulta de una orden sin sesión', async () => {
    const response = await request(app).get(`/api/orders/${ordenId}`);
    expect(response.status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('valida el identificador de la orden antes de consultar la base', async () => {
    mockActiveTenant();
    const response = await request(app)
      .get('/api/orders/no-es-uuid')
      .set('Authorization', `Bearer ${token()}`);
    expect(response.status).toBe(400);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });

  test('devuelve 404 si la orden no existe o pertenece a otra organización', async () => {
    mockActiveTenant([]);
    const response = await request(app)
      .get(`/api/orders/${ordenId}`)
      .set('Authorization', `Bearer ${token()}`);

    expect(response.status).toBe(404);
    const [sql, params] = db.query.mock.calls[1];
    expect(sql).toContain('WHERE id = $1 AND organizacion_id = $2');
    expect(params).toEqual([ordenId, organizacionId]);
  });

  test('devuelve la orden de la organización autenticada', async () => {
    mockActiveTenant([{
      id: ordenId,
      provider: 'stripe',
      provider_ref: 'cs_test_123',
      amount: '19.00',
      currency: 'USD',
      status: 'pending',
      created_at: '2026-12-16T10:00:00.000Z',
    }]);

    const response = await request(app)
      .get(`/api/orders/${ordenId}`)
      .set('Authorization', `Bearer ${token()}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: ordenId, provider: 'stripe', status: 'pending' });
  });

  test('capturar una orden PayPal exige que pertenezca a la organización', async () => {
    db.query.mockResolvedValue({ rows: [] });

    const response = await request(app)
      .post('/api/payments/paypal/capture-order')
      .set('Authorization', `Bearer ${token()}`)
      .send({ paypalOrderId: 'PAYPAL-ORDER-1', orderId: ordenId });

    expect(response.status).toBe(404);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('AND organizacion_id = $3');
    expect(params).toEqual([ordenId, 'paypal', organizacionId]);
  });
});

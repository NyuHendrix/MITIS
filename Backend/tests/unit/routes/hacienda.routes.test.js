process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-hacienda-jwt-secret-for-unit-tests';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(async () => ({ rows: [{ estado_suscripcion: 'active', prueba_hasta: null }] })),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const env = require('../../../src/config/env');
const haciendaRoutes = require('../../../src/routes/hacienda.routes');
const errorHandler = require('../../../src/middlewares/errorHandler');

const app = express();
app.use('/api/v1/hacienda', haciendaRoutes);
app.use(errorHandler);

const token = jwt.sign({
  id: '11111111-1111-4111-8111-111111111111',
  organizacion_id: '22222222-2222-4222-8222-222222222222',
  rol: 'admin',
}, env.jwtSecret, { algorithm: 'HS256', expiresIn: '5m' });

describe('Hacienda routes', () => {
  beforeEach(() => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ respuesta: 'Hacienda' }),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('requiere autenticación MITIS', async () => {
    const response = await request(app).get('/api/v1/hacienda/tipo-cambio/dolar');

    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('consulta todos los servicios y transmite sus parámetros requeridos', async () => {
    const queries = [
      ['/contribuyentes?identificacion=3-101-123456', '/fe/ae', { identificacion: '3101123456' }],
      ['/tipo-cambio/dolar', '/indicadores/tc/dolar', {}],
      [
        '/tipo-cambio/dolar/historico?d=2026-01-01&h=2026-01-07',
        '/indicadores/tc/dolar/historico',
        { d: '2026-01-01', h: '2026-01-07' },
      ],
      ['/tipo-cambio/euro', '/indicadores/tc/euro', {}],
      ['/exoneraciones?autorizacion=AL-00460853-20', '/fe/ex', { autorizacion: 'AL-00460853-20' }],
      ['/cabys?q=jugo%20de%20tomate&top=2', '/fe/cabys', { q: 'jugo de tomate', top: '2' }],
      ['/cabys?codigo=2132100000100', '/fe/cabys', { codigo: '2132100000100' }],
    ];

    for (const [index, [path, upstreamPath, expectedParams]] of queries.entries()) {
      const response = await request(app)
        .get(`/api/v1/hacienda${path}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ respuesta: 'Hacienda' });
      const upstreamUrl = new URL(fetch.mock.calls[index][0]);
      expect(upstreamUrl.pathname).toBe(upstreamPath);
      expect(Object.fromEntries(upstreamUrl.searchParams.entries())).toEqual(expectedParams);
    }
  });

  test('devuelve una tabla de cambio global para el convertidor', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        result: 'success',
        base_code: 'USD',
        time_last_update_utc: new Date().toUTCString(),
        time_next_update_utc: new Date(Date.now() + 60 * 60 * 1000).toUTCString(),
        rates: { USD: 1, CRC: 442.5, EUR: 0.92 },
      }),
    });

    const response = await request(app)
      .get('/api/v1/hacienda/divisas?base=usd')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      baseCode: 'USD',
      rates: { USD: 1, CRC: 442.5, EUR: 0.92 },
      source: 'ExchangeRate-API',
      stale: false,
    });
    expect(new URL(fetch.mock.calls[0][0]).href).toBe('https://open.er-api.com/v6/latest/USD');
  });

  test('describe claramente cuando no hay cotización en vivo y no existe caché', async () => {
    fetch.mockRejectedValueOnce(new Error('upstream network detail'));

    const response = await request(app)
      .get('/api/v1/hacienda/divisas?base=EUR&refresh=true')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(503);
    expect(response.body.mensaje).toBe('El servicio de divisas no está disponible. Inténtalo de nuevo en unos minutos.');
    expect(response.body.mensaje).not.toContain('upstream network detail');
  });

  test('rechaza parámetros inválidos antes de llamar a Hacienda', async () => {
    const historic = await request(app)
      .get('/api/v1/hacienda/tipo-cambio/dolar/historico?d=2026-01-08&h=2026-01-07')
      .set('Authorization', `Bearer ${token}`);
    const exemption = await request(app)
      .get('/api/v1/hacienda/exoneraciones?autorizacion=AL-123')
      .set('Authorization', `Bearer ${token}`);
    const cabys = await request(app)
      .get('/api/v1/hacienda/cabys?q=producto&codigo=2132100000100')
      .set('Authorization', `Bearer ${token}`);
    const exchange = await request(app)
      .get('/api/v1/hacienda/divisas?base=USDX')
      .set('Authorization', `Bearer ${token}`);

    expect(historic.status).toBe(400);
    expect(exemption.status).toBe(400);
    expect(cabys.status).toBe(400);
    expect(exchange.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});

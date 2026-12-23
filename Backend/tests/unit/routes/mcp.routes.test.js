jest.mock('../../../src/config/db', () => ({
  query: jest.fn(async () => ({ rows: [{ estado_suscripcion: 'active', prueba_hasta: null }] })),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-mcp-jwt-secret-for-unit-tests';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

const app = require('../../../src/server');

describe('MITIS MCP', () => {
  test('rechaza herramientas MCP sin autenticación', async () => {
    const response = await request(app)
      .post('/mcp')
      .set('Accept', 'application/json, text/event-stream')
      .set('Content-Type', 'application/json')
      .send({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: {},
      });

    expect(response.status).toBe(401);
  });

  test('lista herramientas de solo lectura a un usuario autenticado', async () => {
    const token = jwt.sign(
      {
        id: '11111111-1111-4111-8111-111111111111',
        organizacion_id: '22222222-2222-4222-8222-222222222222',
        rol: 'admin',
      },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '5m' }
    );

    const response = await request(app)
      .post('/mcp')
      .set('Authorization', `Bearer ${token}`)
      .set('Accept', 'application/json, text/event-stream')
      .set('Content-Type', 'application/json')
      .send({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: {},
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain('get_sales_summary');
    expect(response.text).toContain('get_profit_margins');
    expect(response.text).toContain('get_compliance_status');
  });
});

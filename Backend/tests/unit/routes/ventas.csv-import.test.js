jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7e4-e1a5d6eeb011';
const productId = '0b516297-77c1-4a81-9a02-ae4a5a1a1eed';
const uploadId = 'a0f1a124-15b8-4387-85d5-a018e1e2bb18';

function makeToken(role = 'pyme') {
  return jwt.sign(
    { id: userId, organizacion_id: organizationId, rol: role },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('POST /ventas/importar-csv', () => {
  let client;
  const app = express();

  beforeAll(() => {
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/v1', routes);
  });

  beforeEach(() => {
    db.query.mockReset().mockResolvedValue({
      rows: [{ estado_suscripcion: 'active', prueba_hasta: null }]
    });
    client = {
      query: jest.fn(async (query) => {
        if (query === 'BEGIN' || query === 'COMMIT' || query === 'ROLLBACK') return { rows: [] };
        if (query.includes('INSERT INTO cargas_csv')) return { rows: [{ id: uploadId }] };
        if (query.includes('SELECT id, nombre, precio_unitario, costo_unitario')) {
          return { rows: [{ id: productId, nombre: 'Café', costo_unitario: '250.00' }] };
        }
        return { rows: [] };
      }),
      release: jest.fn(),
    };
    db.getClient.mockReset().mockResolvedValue(client);
  });

  test('imports sales for a PYME atomically and scopes every write to its organization', async () => {
    const response = await request(app)
      .post('/api/v1/ventas/importar-csv')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({
        archivo: 'ventas.csv',
        ventas: [{ producto: 'Café', fecha: '2026-12-01', cantidad: 2, precio_total: 2500 }]
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ cargaId: uploadId, filasImportadas: 1, productosCreados: 0 });
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO cargas_csv'),
      [organizationId, userId, 'ventas.csv', 1]
    );
    const salesInsert = client.query.mock.calls.find(([query]) => query.includes('INSERT INTO ventas'));
    expect(salesInsert[0]).toContain("'csv')");
    expect(salesInsert[1]).toEqual([
      organizationId, uploadId, productId, userId, expect.any(Date), 2, 1250, '250.00', 2500
    ]);
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('rejects malformed rows before opening the import transaction', async () => {
    const response = await request(app)
      .post('/api/v1/ventas/importar-csv')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({ archivo: 'ventas.csv', ventas: [{ producto: '', cantidad: 0, precio_total: -1 }] });

    expect(response.status).toBe(400);
    expect(db.getClient).not.toHaveBeenCalled();
  });
});

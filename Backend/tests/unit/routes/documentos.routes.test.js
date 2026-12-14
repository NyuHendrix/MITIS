jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');

const usuarioId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizacionId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const documentoId = '7f2e4fd0-5d27-4e8e-9c5f-3c2c8ad0f111';
const app = express();
app.use(express.json());
app.use('/api/v1', routes);

function mockActiveTenant() {
  db.query.mockReset();
  db.query.mockImplementation(async (sql) => (
    sql.includes('SELECT estado_suscripcion')
      ? { rows: [{ estado_suscripcion: 'active' }] }
      : { rows: [] }
  ));
}

function token(rol) {
  return jwt.sign(
    { id: usuarioId, organizacion_id: organizacionId, rol },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('Documentos de conocimiento API', () => {
  beforeEach(() => db.query.mockReset());

  test('lista documentos activos de la organización para roles de lectura', async () => {
    mockActiveTenant();
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [{ id: documentoId, titulo: 'Manual', activo: true, caracteres: 120 }] }
    ));

    const response = await request(app)
      .get('/api/v1/documentos')
      .set('Authorization', `Bearer ${token('analista')}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(db.query.mock.calls[1][0]).toContain('FROM documentos_conocimiento');
    expect(db.query.mock.calls[1][1]).toEqual([organizacionId]);
  });

  test('solo un administrador puede crear documentos y se valida el cuerpo', async () => {
    mockActiveTenant();

    const prohibido = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${token('vendedor')}`)
      .send({ titulo: 'Manual', contenido: 'Contenido de prueba.' });
    expect(prohibido.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);

    mockActiveTenant();
    const invalido = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ titulo: '', contenido: '' });
    expect(invalido.status).toBe(400);

    mockActiveTenant();
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [{ id: documentoId, titulo: 'Manual', activo: true }] }
    ));
    const creado = await request(app)
      .post('/api/v1/documentos')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ titulo: 'Manual', contenido: 'Contenido de prueba.' });
    expect(creado.status).toBe(201);
    expect(db.query.mock.calls[1][1]).toEqual([organizacionId, 'Manual', 'Contenido de prueba.', usuarioId]);
  });

  test('desactiva un documento y devuelve 404 si no pertenece a la organización', async () => {
    mockActiveTenant();
    let updateCount = 0;
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      updateCount += 1;
      return updateCount === 1 ? { rows: [] } : { rows: [{ id: documentoId, activo: false }] };
    });

    const noEncontrado = await request(app)
      .post(`/api/v1/documentos/${documentoId}/desactivar`)
      .set('Authorization', `Bearer ${token('admin')}`);
    expect(noEncontrado.status).toBe(404);

    const desactivado = await request(app)
      .post(`/api/v1/documentos/${documentoId}/desactivar`)
      .set('Authorization', `Bearer ${token('admin')}`);
    expect(desactivado.status).toBe(200);
    expect(desactivado.body.activo).toBe(false);
    expect(db.query.mock.calls[3][1]).toEqual([documentoId, organizacionId]);
  });

  test('rechaza identificadores que no son UUID', async () => {
    mockActiveTenant();
    const response = await request(app)
      .post('/api/v1/documentos/no-es-uuid/desactivar')
      .set('Authorization', `Bearer ${token('admin')}`);
    expect(response.status).toBe(400);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });
});
jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));
jest.mock('../../../src/services/ia/agentResponder', () => ({
  generar: jest.fn().mockResolvedValue({ proveedor: 'kimi', estado: 'no_configurada' }),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes');

const usuarioId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizacionId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const app = express();
app.use(express.json());
app.use('/api/v1', routes);

function token(rol) {
  return jwt.sign(
    { id: usuarioId, organizacion_id: organizacionId, rol },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('Agentes API', () => {
  beforeEach(() => db.query.mockReset());

  test('ejecuta el alcance contable y registra la acción sin llamar proveedores externos', async () => {
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT id_agente')
        ? { rows: [{ id_agente: 9 }] }
        : { rows: [] }
    ));

    const response = await request(app)
      .post('/api/v1/agentes/ejecutar')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({
        agente: 'asistente_contable',
        accion: 'alcance',
        parametros: {},
      });

    expect(response.status).toBe(200);
    expect(response.body.rol).toBe('asistente_contable');
    expect(response.body.tareas_no_disponibles).toContain(
      'Cálculo/liquidación de impuestos, declaraciones, firma o presentación ante Hacienda.'
    );
    expect(db.query).toHaveBeenCalledTimes(2);
    expect(db.query.mock.calls[1][0]).toContain('INSERT INTO bitacora_agente');
    expect(db.query.mock.calls[1][1]).toEqual([
      organizacionId,
      9,
      usuarioId,
      'asistente_contable:alcance',
      'Ejecución completada.',
      'correcto',
      expect.any(Number),
    ]);
  });

  test('lista solo los agentes activos y traduce códigos heredados de la base al contrato API', async () => {
    db.query.mockResolvedValue({
      rows: [{ codigo: 'analista_margen' }, { codigo: 'narrador_reportes' }],
    });

    const response = await request(app)
      .get('/api/v1/agentes')
      .set('Authorization', `Bearer ${token('admin')}`);

    expect(response.status).toBe(200);
    expect(response.body.map((agent) => agent.codigo)).toEqual([
      'analista_margenes',
      'analista_reportes',
    ]);
  });

  test('usa el código registrado en la base para ejecutar el agente de márgenes', async () => {
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT id_agente')
        ? { rows: [{ id_agente: 9 }] }
        : { rows: [] }
    ));

    const response = await request(app)
      .post('/api/v1/agentes/ejecutar')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({
        agente: 'analista_margenes',
        accion: 'analizar',
        parametros: { desde: '2026-01-01', hasta: '2026-01-31' },
      });

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[0][1]).toEqual(['analista_margen']);
  });

  test('rechaza roles no autorizados y registra el intento', async () => {
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT id_agente')
        ? { rows: [{ id_agente: 9 }] }
        : { rows: [] }
    ));

    const response = await request(app)
      .post('/api/v1/agentes/ejecutar')
      .set('Authorization', `Bearer ${token('vendedor')}`)
      .send({
        agente: 'asistente_contable',
        accion: 'alcance',
        parametros: {},
      });

    expect(response.status).toBe(403);
    expect(db.query.mock.calls[1][1][5]).toBe('rechazado');
  });
});

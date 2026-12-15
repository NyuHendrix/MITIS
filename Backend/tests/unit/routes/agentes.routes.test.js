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
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      if (sql.includes('SELECT id_agente')) return { rows: [{ id_agente: 9 }] };
      return { rows: [] };
    });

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
    expect(db.query).toHaveBeenCalledTimes(3);
    expect(db.query.mock.calls[2][0]).toContain('INSERT INTO bitacora_agente');
    expect(db.query.mock.calls[2][1]).toEqual([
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
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [{ codigo: 'analista_margen' }, { codigo: 'narrador_reportes' }] }
    ));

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
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      if (sql.includes('SELECT id_agente')) return { rows: [{ id_agente: 9 }] };
      return { rows: [] };
    });

    const response = await request(app)
      .post('/api/v1/agentes/ejecutar')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({
        agente: 'analista_margenes',
        accion: 'analizar',
        parametros: { desde: '2026-01-01', hasta: '2026-01-31' },
      });

    expect(response.status).toBe(200);
    expect(db.query.mock.calls[1][1]).toEqual(['analista_margen']);
  });

  test('expone las capacidades de IA configuradas sin consultar la base de agentes', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'active' }] });
    const response = await request(app)
      .get('/api/v1/agentes/modelos')
      .set('Authorization', `Bearer ${token('admin')}`);

    expect(response.status).toBe(200);
    expect(response.body.proveedor).toMatchObject({
      proveedor: expect.any(String),
      configurado: expect.any(Boolean),
      modeloChat: expect.anything(),
    });
    expect(response.body.capacidades).toEqual({
      chat: expect.any(Boolean),
      vision: expect.any(Boolean),
      imagen: expect.any(Boolean),
    });
    expect(response.body.modelos_locales.map((modelo) => modelo.nombre)).toEqual(
      expect.arrayContaining(['local:rag-embeddings-v1', 'local:regresion-lineal-v1'])
    );
    expect(response.body.clasificador.categorias_agentes).toContain('mapeo_csv');
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(db.query.mock.calls[0][0]).toContain('SELECT estado_suscripcion');
  });

  test('muestra consumo y límites usando la organización de la sesión', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      return { rows: [{
        plan_codigo: 'esencial',
        plan_nombre: 'Esencial',
        proveedor: 'openai',
        tokens_mensuales: '100000',
        tokens_utilizados: '1250',
        tokens_reservados: '100',
        tokens_extra: '0',
        activo: true,
        seleccionado: false,
      }] };
    });

    const response = await request(app)
      .get('/api/v1/agentes/consumo')
      .set('Authorization', `Bearer ${token('vendedor')}`);

    expect(response.status).toBe(200);
    expect(response.body.plan).toEqual({ codigo: 'esencial', nombre: 'Esencial' });
    expect(response.body.proveedores[0]).toMatchObject({
      proveedor: 'openai',
      limiteMensual: 100000,
      tokensUtilizados: 1250,
      tokensReservados: 100,
      tokensDisponibles: 98650,
    });
    expect(db.query.mock.calls[1][1]).toEqual([organizacionId]);
    expect(db.query.mock.calls[1][0]).toContain('WHERE o.id = $1');
  });

  test('bloquea en el servidor a colaboradores que intentan cambiar los modelos de la empresa', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'active' }] });

    const response = await request(app)
      .patch('/api/v1/agentes/modelos/openai')
      .set('Authorization', `Bearer ${token('analista')}`)
      .send({ activo: false });

    expect(response.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  test('rechaza roles no autorizados y registra el intento', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      if (sql.includes('SELECT id_agente')) return { rows: [{ id_agente: 9 }] };
      return { rows: [] };
    });

    const response = await request(app)
      .post('/api/v1/agentes/ejecutar')
      .set('Authorization', `Bearer ${token('vendedor')}`)
      .send({
        agente: 'asistente_contable',
        accion: 'alcance',
        parametros: {},
      });

    expect(response.status).toBe(403);
    expect(db.query.mock.calls[2][1][5]).toBe('rechazado');
  });

  test('lista las ejecuciones de la organización con filtros y límite validados', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      if (sql.includes('FROM bitacora_agente')) {
        return { rows: [{ id: 'e1', agente: 'breidy', resultado: 'correcto' }] };
      }
      return { rows: [] };
    });

    const response = await request(app)
      .get('/api/v1/agentes/ejecuciones?agente=breidy&resultado=correcto&limit=10')
      .set('Authorization', `Bearer ${token('admin')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ id: 'e1', agente: 'breidy', resultado: 'correcto' }]);
    const [sql, params] = db.query.mock.calls[1];
    expect(sql).toContain('FROM bitacora_agente');
    expect(sql).toContain('a.codigo = ANY($2::text[])');
    expect(sql).toContain('b.resultado = $3');
    expect(sql).toContain('LIMIT $4');
    expect(params).toEqual([organizacionId, ['breidy'], 'correcto', 10]);
  });

  test('lista las ejecuciones de un agente usando su código heredado de la base', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) return { rows: [{ estado_suscripcion: 'active' }] };
      if (sql.includes('FROM bitacora_agente')) return { rows: [] };
      return { rows: [] };
    });

    const response = await request(app)
      .get('/api/v1/agentes/analista_margenes/ejecuciones')
      .set('Authorization', `Bearer ${token('admin')}`);

    expect(response.status).toBe(200);
    const [sql, params] = db.query.mock.calls[1];
    expect(sql).toContain('FROM bitacora_agente');
    expect(params).toEqual([organizacionId, ['analista_margen'], 25]);
  });

  test('rechaza el historial de agentes no autorizados o inexistentes', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'active' }] });

    const noAutorizado = await request(app)
      .get('/api/v1/agentes/analista_margenes/ejecuciones')
      .set('Authorization', `Bearer ${token('auditor')}`);
    expect(noAutorizado.status).toBe(403);

    const inexistente = await request(app)
      .get('/api/v1/agentes/desconocido/ejecuciones')
      .set('Authorization', `Bearer ${token('admin')}`);
    expect(inexistente.status).toBe(404);
    expect(db.query).toHaveBeenCalledTimes(2);
  });

  test('rechaza el listado global de ejecuciones para roles sin permiso', async () => {
    db.query.mockResolvedValue({ rows: [{ estado_suscripcion: 'active' }] });

    const response = await request(app)
      .get('/api/v1/agentes/ejecuciones')
      .set('Authorization', `Bearer ${token('vendedor')}`);

    expect(response.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
  });
});

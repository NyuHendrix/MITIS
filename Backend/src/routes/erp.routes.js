const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');

const router = express.Router();
const readRoles = ['admin', 'analista', 'vendedor', 'auditor'];
const writeRoles = ['admin', 'analista', 'vendedor'];

router.get('/resumen', verifyJWT, rbac(...readRoles), async (req, res) => {
  const organizationId = req.usuario.organizacion_id;
  const { rows } = await db.query(
    `SELECT 'crm' AS modulo, count(*)::integer AS registros FROM erp_crm_contactos WHERE organizacion_id = $1
     UNION ALL SELECT 'compras', count(*)::integer FROM erp_compras_ordenes WHERE organizacion_id = $1
     UNION ALL SELECT 'inventario', count(*)::integer FROM erp_inventario_movimientos WHERE organizacion_id = $1
     UNION ALL SELECT 'rrhh', count(*)::integer FROM erp_rrhh_empleados WHERE organizacion_id = $1
     UNION ALL SELECT 'proyectos', count(*)::integer FROM erp_proyectos WHERE organizacion_id = $1
     UNION ALL SELECT 'contabilidad', count(*)::integer FROM contabilidad_documentos WHERE organizacion_id = $1`,
    [organizationId]
  );
  return res.json(rows);
});

router.get('/modulos', verifyJWT, rbac(...readRoles), async (req, res) => {
  const organizationId = req.usuario.organizacion_id;
  if (req.usuario.rol !== 'auditor') {
    await db.query(
      `INSERT INTO erp_modulos_configuracion (organizacion_id, modulo)
       SELECT $1, modulo
       FROM unnest(ARRAY['contabilidad','inventario','crm','rrhh','proyectos','compras']::text[]) AS modulo
       ON CONFLICT (organizacion_id, modulo) DO NOTHING`,
      [organizationId]
    );
  }
  const { rows } = await db.query(
    `SELECT modulo, activo, configuracion, actualizado_en
     FROM erp_modulos_configuracion
     WHERE organizacion_id = $1
     ORDER BY modulo`,
    [organizationId]
  );
  return res.json(rows);
});

const moduleSchema = Joi.object({
  activo: Joi.boolean().required(),
  configuracion: Joi.object().default({}),
});

router.put('/modulos/:modulo', verifyJWT, rbac('admin'), validate(moduleSchema), async (req, res) => {
  const allowed = ['contabilidad', 'inventario', 'crm', 'rrhh', 'proyectos', 'compras'];
  if (!allowed.includes(req.params.modulo)) {
    return res.status(400).json({ mensaje: 'El módulo no es válido.' });
  }
  const { activo, configuracion } = req.body;
  const { rows } = await db.query(
    `INSERT INTO erp_modulos_configuracion (organizacion_id, modulo, activo, configuracion)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (organizacion_id, modulo)
     DO UPDATE SET activo = EXCLUDED.activo,
                   configuracion = EXCLUDED.configuracion,
                   actualizado_en = now()
     RETURNING modulo, activo, configuracion, actualizado_en`,
    [req.usuario.organizacion_id, req.params.modulo, activo, configuracion]
  );
  return res.json(rows[0]);
});

const catalogRoutes = [
  {
    path: 'crm', table: 'erp_crm_contactos',
    schema: Joi.object({
      nombre: Joi.string().trim().min(1).max(200).required(),
      correo: Joi.string().email().allow('', null),
      telefono: Joi.string().trim().max(50).allow('', null),
      etapa: Joi.string().trim().max(50).default('prospecto'),
      valor_estimado: Joi.number().min(0).default(0),
    }),
  },
  {
    path: 'proveedores', table: 'erp_compras_proveedores',
    schema: Joi.object({
      nombre: Joi.string().trim().min(1).max(200).required(),
      identificacion: Joi.string().trim().max(100).allow('', null),
      correo: Joi.string().email().allow('', null),
      telefono: Joi.string().trim().max(50).allow('', null),
      activo: Joi.boolean().default(true),
    }),
  },
  {
    path: 'empleados', table: 'erp_rrhh_empleados',
    schema: Joi.object({
      nombre: Joi.string().trim().min(1).max(200).required(),
      puesto: Joi.string().trim().max(120).allow('', null),
      departamento: Joi.string().trim().max(120).allow('', null),
      estado: Joi.string().valid('activo', 'licencia', 'inactivo').default('activo'),
    }),
  },
  {
    path: 'proyectos', table: 'erp_proyectos',
    schema: Joi.object({
      nombre: Joi.string().trim().min(1).max(200).required(),
      descripcion: Joi.string().allow('', null),
      estado: Joi.string().valid('planificacion', 'activo', 'pausado', 'completado', 'cancelado').default('planificacion'),
      fecha_inicio: Joi.date().iso().allow(null),
      fecha_fin: Joi.date().iso().allow(null),
    }),
  },
];

for (const catalog of catalogRoutes) {
  router.get(`/${catalog.path}`, verifyJWT, rbac(...readRoles), async (req, res) => {
    const { rows } = await db.query(
      `SELECT * FROM ${catalog.table} WHERE organizacion_id = $1 ORDER BY creado_en DESC`,
      [req.usuario.organizacion_id]
    );
    return res.json(rows);
  });

  router.post(`/${catalog.path}`, verifyJWT, rbac(...writeRoles), validate(catalog.schema), async (req, res) => {
    const entries = Object.entries(req.body);
    const columns = entries.map(([key]) => key);
    const values = entries.map(([, value]) => value);
    values.unshift(req.usuario.organizacion_id);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
    const columnSql = ['organizacion_id', ...columns].join(', ');
    const { rows } = await db.query(
      `INSERT INTO ${catalog.table} (${columnSql}) VALUES (${placeholders}) RETURNING *`,
      values
    );
    return res.status(201).json(rows[0]);
  });
}

router.post('/inventario', verifyJWT, rbac(...writeRoles), validate(Joi.object({
  producto_id: Joi.string().guid().required(),
  tipo: Joi.string().valid('entrada', 'salida', 'ajuste').required(),
  cantidad: Joi.number().required(),
  costo_unitario: Joi.number().min(0).allow(null),
  motivo: Joi.string().trim().max(200).allow('', null),
  referencia: Joi.string().trim().max(200).allow('', null),
})), async (req, res) => {
  const { producto_id, tipo, cantidad, costo_unitario = null, motivo = null, referencia = null } = req.body;
  const { rows } = await db.query(
    `INSERT INTO erp_inventario_movimientos
     (organizacion_id, producto_id, tipo, cantidad, costo_unitario, motivo, referencia)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [req.usuario.organizacion_id, producto_id, tipo, cantidad, costo_unitario, motivo, referencia]
  );
  return res.status(201).json(rows[0]);
});

router.get('/inventario', verifyJWT, rbac(...readRoles), async (req, res) => {
  const { rows } = await db.query(
    `SELECT m.*, p.nombre AS producto_nombre
     FROM erp_inventario_movimientos m
     LEFT JOIN productos p ON p.id = m.producto_id AND p.organizacion_id = m.organizacion_id
     WHERE m.organizacion_id = $1
     ORDER BY m.creado_en DESC`,
    [req.usuario.organizacion_id]
  );
  return res.json(rows);
});

router.get('/cron', verifyJWT, rbac(...readRoles), async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, codigo, activo, hora_utc, ultima_ejecucion, configuracion, actualizado_en
     FROM erp_cron_configuracion
     WHERE organizacion_id = $1
     ORDER BY codigo`,
    [req.usuario.organizacion_id]
  );
  return res.json(rows);
});

router.put('/cron/:codigo', verifyJWT, rbac('admin'), validate(Joi.object({
  activo: Joi.boolean().required(),
  hora_utc: Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).required(),
  configuracion: Joi.object().default({}),
})), async (req, res) => {
  if (!['reportes_15_dias', 'reportes_fin_mes'].includes(req.params.codigo)) {
    return res.status(400).json({ mensaje: 'El tipo de trabajo CRON no es válido.' });
  }
  const { activo, hora_utc, configuracion } = req.body;
  if (hora_utc !== '08:00') {
    return res.status(400).json({ mensaje: 'La hora soportada actualmente por el trabajo diario es 08:00 UTC.' });
  }
  const { rows } = await db.query(
    `INSERT INTO erp_cron_configuracion
     (organizacion_id, codigo, activo, hora_utc, configuracion)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (organizacion_id, codigo)
     DO UPDATE SET activo = EXCLUDED.activo,
                   hora_utc = EXCLUDED.hora_utc,
                   configuracion = EXCLUDED.configuracion,
                   actualizado_en = now()
     RETURNING id, codigo, activo, hora_utc, ultima_ejecucion, configuracion`,
    [req.usuario.organizacion_id, req.params.codigo, activo, hora_utc, configuracion]
  );
  return res.json(rows[0]);
});

router.get('/cron/ejecuciones', verifyJWT, rbac(...readRoles), async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, codigo, estado, detalle, creado_en
     FROM erp_cron_ejecuciones
     WHERE organizacion_id = $1
     ORDER BY creado_en DESC
     LIMIT 100`,
    [req.usuario.organizacion_id]
  );
  return res.json(rows);
});

module.exports = router;

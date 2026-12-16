const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const entitlements = require('../services/ia/entitlements');

const router = express.Router();
const ASSIGNABLE_ROLES = ['admin_maestro', 'admin', 'pyme', 'analista', 'vendedor', 'auditor'];
const PROFILE_ROLE = Object.freeze({
  admin_maestro: 'admin_maestro',
  admin: 'admin',
  pyme: 'pyme',
  analista: 'colaborador',
  vendedor: 'pyme',
  auditor: 'auditor',
});

router.get('/summary', verifyJWT, rbac('admin'), async (req, res) => {
  const isMaster = req.usuario.rol === 'admin_maestro';
  const { rows } = await db.query(
    `SELECT
       (SELECT count(DISTINCT o.id)::integer
        FROM public.organizaciones AS o
        JOIN public.usuarios AS u
         ON u.organizacion_id = o.id
        JOIN public.roles AS r
          ON r.id_rol = u.id_rol AND r.codigo IN ('admin', 'pyme', 'vendedor')
        WHERE ($2::boolean OR o.id = $1)) AS registered_companies,
       (SELECT count(*)::integer
        FROM public.bitacora_agente AS b
        JOIN public.agentes AS a ON a.id_agente = b.id_agente
        WHERE a.codigo = 'breidy'
          AND ($2::boolean OR b.organizacion_id = $1)) AS breidy_calls,
       (SELECT count(*)::integer
        FROM public.cargas_csv
        WHERE ($2::boolean OR organizacion_id = $1)) AS csv_loads,
       (SELECT count(*)::integer
        FROM public.erp_cron_configuracion
        WHERE ($2::boolean OR organizacion_id = $1) AND activo = true) AS active_automations,
       (SELECT count(*)::integer
        FROM public.erp_cron_configuracion
        WHERE ($2::boolean OR organizacion_id = $1)) AS total_automations`,
    [req.usuario.organizacion_id, isMaster]
  );
  const summary = rows[0];

  return res.json({
    registeredCompanies: summary.registered_companies,
    breidyCalls: summary.breidy_calls,
    csvLoads: summary.csv_loads,
    activeAutomations: summary.active_automations,
    totalAutomations: summary.total_automations,
  });
});

router.get('/users', verifyJWT, rbac('admin'), async (req, res) => {
  const isMaster = req.usuario.rol === 'admin_maestro';
  const { rows } = await db.query(
    `SELECT u.id, r.codigo AS role
     FROM usuarios AS u
     JOIN roles AS r ON r.id_rol = u.id_rol
     WHERE u.activo = true
       AND ($1::boolean OR u.organizacion_id = $2)
     ORDER BY CASE r.codigo
       WHEN 'admin_maestro' THEN 0
       WHEN 'admin' THEN 1
       WHEN 'auditor' THEN 2
       WHEN 'pyme' THEN 3
       WHEN 'vendedor' THEN 4
       WHEN 'analista' THEN 5
       ELSE 6
     END, u.creado_en, u.id`,
    [isMaster, req.usuario.organizacion_id]
  );
  return res.json(rows.map((account, index) => ({
    id: account.id,
    accountNumber: index + 1,
    role: account.role,
  })));
});

router.patch('/users/:id/role', verifyJWT, rbac('admin'), async (req, res) => {
  const params = Joi.object({ id: Joi.string().guid().required() }).validate(req.params);
  const body = Joi.object({ role: Joi.string().valid(...ASSIGNABLE_ROLES).required() }).validate(req.body);
  if (params.error || body.error) {
    return res.status(400).json({ mensaje: 'La cuenta o el rol no son válidos.' });
  }

  const isMaster = req.usuario.rol === 'admin_maestro';
  if (!isMaster && body.value.role !== 'analista') {
    return res.status(403).json({ mensaje: 'Solo el administrador maestro puede asignar este rol.' });
  }
  if (params.value.id === req.usuario.id) {
    return res.status(400).json({ mensaje: 'No puedes cambiar tu propio rol.' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const targetResult = await client.query(
      `SELECT u.id, u.organizacion_id, u.auth_user_id
       FROM usuarios AS u
       WHERE u.id = $1
         AND u.activo = true
         AND ($2::boolean OR u.organizacion_id = $3)
       FOR UPDATE`,
      [params.value.id, isMaster, req.usuario.organizacion_id]
    );
    const target = targetResult.rows[0];
    if (!target) {
      await client.query('ROLLBACK');
      return res.status(404).json({ mensaje: 'Cuenta no encontrada.' });
    }

    const roleResult = await client.query(
      'SELECT id_rol FROM roles WHERE codigo = $1',
      [body.value.role]
    );
    if (!roleResult.rows[0]) {
      throw new Error('El rol solicitado no existe en el catálogo.');
    }

    await client.query(
      'UPDATE usuarios SET id_rol = $1, actualizado_en = now() WHERE id = $2',
      [roleResult.rows[0].id_rol, target.id]
    );
    await client.query(
      'UPDATE sesiones_activas SET rol = $1 WHERE usuario_id = $2 AND activa = true',
      [body.value.role, target.id]
    );
    if (target.auth_user_id) {
      await client.query(
        `INSERT INTO profiles (id, company_id, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE
         SET company_id = EXCLUDED.company_id,
             role = EXCLUDED.role`,
        [
          target.auth_user_id,
          body.value.role === 'admin_maestro' ? null : target.organizacion_id,
          PROFILE_ROLE[body.value.role],
        ]
      );
    }
    await client.query('COMMIT');
    return res.json({ id: target.id, role: body.value.role });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

router.get('/ai/token-requests', verifyJWT, rbac('admin'), async (req, res) => {
  const isMaster = req.usuario.rol === 'admin_maestro';
  return res.json(await entitlements.listTokenRequests({
    organizationId: req.usuario.organizacion_id,
    isMaster,
  }));
});

router.patch('/ai/token-requests/:id', verifyJWT, rbac('admin'), async (req, res) => {
  const params = Joi.object({ id: Joi.string().guid().required() }).validate(req.params);
  const body = Joi.object({
    decision: Joi.string().valid('approve', 'reject').required(),
    tokensAprobados: Joi.number().integer().min(1).max(5000000)
      .when('decision', { is: 'approve', then: Joi.required(), otherwise: Joi.forbidden() }),
  }).unknown(false).validate(req.body);
  if (params.error || body.error) {
    return res.status(400).json({ mensaje: 'La decisión o los tokens aprobados no son válidos.' });
  }
  const result = await entitlements.reviewTokenRequest({
    id: params.value.id,
    reviewerId: req.usuario.id,
    isMaster: req.usuario.rol === 'admin_maestro',
    approved: body.value.decision === 'approve',
    approvedTokens: body.value.tokensAprobados,
  });
  return res.json(result);
});

router.get('/organizaciones', verifyJWT, rbac('admin'), async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, nombre, plan, created_at
     FROM organizaciones
     ORDER BY created_at DESC`
  );
  return res.json(rows);
});

router.post('/organizaciones', verifyJWT, rbac('admin'), async (req, res) => {
  const schema = Joi.object({
    nombre: Joi.string().trim().min(2).max(150).required(),
    plan: Joi.string().trim().max(50).default('basico'),
  }).unknown(false);
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ mensaje: error.message });

  const { rows } = await db.query(
    `INSERT INTO organizaciones (nombre, plan)
     VALUES ($1, $2)
     RETURNING id, nombre, plan, created_at`,
    [value.nombre, value.plan]
  );
  return res.status(201).json(rows[0]);
});

router.patch('/organizaciones/:id', verifyJWT, rbac('admin'), async (req, res) => {
  const params = Joi.object({ id: Joi.string().guid().required() }).validate(req.params);
  const body = Joi.object({
    nombre: Joi.string().trim().min(2).max(150),
    plan: Joi.string().trim().max(50),
  }).min(1).unknown(false).validate(req.body);
  if (params.error || body.error) {
    return res.status(400).json({ mensaje: 'Datos de organización inválidos.' });
  }
  const fields = [];
  const values = [params.value.id];
  if (body.value.nombre !== undefined) {
    values.push(body.value.nombre);
    fields.push(`nombre = $${values.length}`);
  }
  if (body.value.plan !== undefined) {
    values.push(body.value.plan);
    fields.push(`plan = $${values.length}`);
  }
  const { rows } = await db.query(
    `UPDATE organizaciones SET ${fields.join(', ')} WHERE id = $1 RETURNING id, nombre, plan, created_at`,
    values
  );
  if (!rows[0]) return res.status(404).json({ mensaje: 'Organización no encontrada.' });
  return res.json(rows[0]);
});

router.delete('/organizaciones/:id', verifyJWT, rbac('admin'), async (req, res) => {
  const params = Joi.object({ id: Joi.string().guid().required() }).validate(req.params);
  if (params.error) return res.status(400).json({ mensaje: 'ID de organización inválido.' });
  const { rowCount } = await db.query(`DELETE FROM organizaciones WHERE id = $1`, [params.value.id]);
  if (!rowCount) return res.status(404).json({ mensaje: 'Organización no encontrada.' });
  return res.json({ eliminada: true });
});

module.exports = router;

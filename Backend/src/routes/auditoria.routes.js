const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');

const router = express.Router();
const dateSchema = Joi.date().iso();

router.get('/', verifyJWT, rbac('admin', 'analista', 'auditor'), async (req, res) => {
  const filtersSchema = Joi.object({
    accion: Joi.string().trim().max(100),
    entidad: Joi.string().trim().max(100),
    desde: dateSchema,
    hasta: dateSchema,
    limit: Joi.number().integer().min(1).max(200).default(100),
  }).unknown(false);
  const { error, value } = filtersSchema.validate(req.query);
  if (error) {
    return res.status(400).json({ mensaje: 'Los filtros de búsqueda no son válidos.' });
  }

  const desde = value.desde?.toISOString().slice(0, 10);
  const hasta = value.hasta?.toISOString().slice(0, 10);
  if (desde && hasta && desde > hasta) {
    return res.status(400).json({ mensaje: 'El rango de fechas no es válido.' });
  }

  const conditions = ['organizacion_id = $1'];
  const params = [req.usuario.organizacion_id];
  for (const [column, valueToAdd] of [
    ['accion', value.accion],
    ['entidad', value.entidad],
    ['creado_en >=', desde],
    ['creado_en <', hasta ? `${hasta}T23:59:59.999Z` : undefined],
  ]) {
    if (valueToAdd !== undefined) {
      params.push(valueToAdd);
      conditions.push(`${column} $${params.length}`);
    }
  }
  params.push(value.limit);

  const { rows } = await db.query(
    `SELECT id, organizacion_id, usuario_id, accion, entidad, entidad_id, detalle, creado_en
     FROM auditoria
     WHERE ${conditions.join(' AND ')}
     ORDER BY creado_en DESC
     LIMIT $${params.length}`,
    params
  );
  return res.json(rows);
});

module.exports = router;

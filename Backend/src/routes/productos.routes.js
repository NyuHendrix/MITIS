const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');

const router = express.Router();
const readRoles = ['admin', 'analista', 'vendedor', 'auditor'];
const uuidSchema = Joi.string().guid().required();

const productSchema = Joi.object({
  nombre: Joi.string().trim().min(1).max(200).required(),
  precio_unitario: Joi.number().min(0).precision(2).required(),
  costo_unitario: Joi.number().min(0).precision(2).allow(null),
});

const updateProductSchema = Joi.object({
  nombre: Joi.string().trim().min(1).max(200),
  precio_unitario: Joi.number().min(0).precision(2),
  costo_unitario: Joi.number().min(0).precision(2).allow(null),
}).min(1);

function validateId(req, res, next) {
  const { error } = uuidSchema.validate(req.params.id);
  if (error) {
    return res.status(400).json({ mensaje: 'El identificador del producto no es válido.' });
  }
  return next();
}

router.get('/', verifyJWT, rbac(...readRoles), async (req, res) => {
  const querySchema = Joi.object({
    nombre: Joi.string().trim().max(200).allow(''),
  }).unknown(false);
  const { error, value } = querySchema.validate(req.query);
  if (error) {
    return res.status(400).json({ mensaje: 'Los filtros de búsqueda no son válidos.' });
  }

  const { rows } = await db.query(
    `SELECT id, organizacion_id, nombre, precio_unitario, costo_unitario, creado_en, actualizado_en
     FROM productos
     WHERE organizacion_id = $1
       AND ($2::text IS NULL OR nombre ILIKE '%' || $2 || '%')
     ORDER BY nombre`,
    [req.usuario.organizacion_id, value.nombre || null]
  );
  return res.json(rows);
});

router.get('/:id', verifyJWT, rbac(...readRoles), validateId, async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, organizacion_id, nombre, precio_unitario, costo_unitario, creado_en, actualizado_en
     FROM productos
     WHERE organizacion_id = $1 AND id = $2`,
    [req.usuario.organizacion_id, req.params.id]
  );

  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Producto no encontrado.' });
  }
  return res.json(rows[0]);
});

router.post('/', verifyJWT, rbac('admin'), validate(productSchema), async (req, res) => {
  const { nombre, precio_unitario, costo_unitario = null } = req.body;
  const { rows } = await db.query(
    `INSERT INTO productos (organizacion_id, nombre, precio_unitario, costo_unitario)
     VALUES ($1, $2, $3, $4)
     RETURNING id, organizacion_id, nombre, precio_unitario, costo_unitario, creado_en, actualizado_en`,
    [req.usuario.organizacion_id, nombre, precio_unitario, costo_unitario]
  );
  return res.status(201).json(rows[0]);
});

async function updateProduct(req, res) {
  const columns = {
    nombre: 'nombre',
    precio_unitario: 'precio_unitario',
    costo_unitario: 'costo_unitario',
  };
  const entries = Object.entries(req.body);
  const values = entries.map(([, value]) => value);
  const assignments = entries.map(([key], index) => `${columns[key]} = $${index + 1}`);
  const organizationIndex = values.length + 1;
  const idIndex = values.length + 2;
  values.push(req.usuario.organizacion_id, req.params.id);

  const { rows } = await db.query(
    `UPDATE productos
     SET ${assignments.join(', ')}, actualizado_en = now()
     WHERE organizacion_id = $${organizationIndex} AND id = $${idIndex}
     RETURNING id, organizacion_id, nombre, precio_unitario, costo_unitario, creado_en, actualizado_en`,
    values
  );

  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Producto no encontrado.' });
  }
  return res.json(rows[0]);
}

router.put('/:id', verifyJWT, rbac('admin'), validateId, validate(updateProductSchema), updateProduct);
router.patch('/:id', verifyJWT, rbac('admin'), validateId, validate(updateProductSchema), updateProduct);

router.delete('/:id', verifyJWT, rbac('admin'), validateId, async (req, res) => {
  const { rowCount } = await db.query(
    'DELETE FROM productos WHERE organizacion_id = $1 AND id = $2',
    [req.usuario.organizacion_id, req.params.id]
  );
  if (!rowCount) {
    return res.status(404).json({ mensaje: 'Producto no encontrado.' });
  }
  return res.status(204).end();
});

module.exports = router;

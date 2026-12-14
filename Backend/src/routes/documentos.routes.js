const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');

const router = express.Router();
const uuidSchema = Joi.string().guid().required();

const documentoSchema = Joi.object({
  titulo: Joi.string().trim().min(1).max(200).required(),
  contenido: Joi.string().trim().min(1).max(50000).required(),
}).unknown(false);

function validateId(req, res, next) {
  const { error } = uuidSchema.validate(req.params.id);
  if (error) {
    return res.status(400).json({ mensaje: 'El identificador del documento no es válido.' });
  }
  return next();
}

router.get('/', verifyJWT, rbac('admin', 'analista', 'auditor'), async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, titulo, activo, creado_en, actualizado_en, char_length(contenido) AS caracteres
     FROM documentos_conocimiento
     WHERE organizacion_id = $1 AND activo = true
     ORDER BY actualizado_en DESC
     LIMIT 200`,
    [req.usuario.organizacion_id]
  );
  return res.json(rows);
});

router.post('/', verifyJWT, rbac('admin'), validate(documentoSchema), async (req, res) => {
  const { titulo, contenido } = req.body;
  const { rows } = await db.query(
    `INSERT INTO documentos_conocimiento (organizacion_id, titulo, contenido, creado_por)
     VALUES ($1, $2, $3, $4)
     RETURNING id, titulo, activo, creado_en, actualizado_en`,
    [req.usuario.organizacion_id, titulo, contenido, req.usuario.id]
  );
  return res.status(201).json(rows[0]);
});

router.post('/:id/desactivar', verifyJWT, rbac('admin'), validateId, async (req, res) => {
  const { rows } = await db.query(
    `UPDATE documentos_conocimiento
     SET activo = false
     WHERE id = $1 AND organizacion_id = $2 AND activo = true
     RETURNING id, titulo, activo, actualizado_en`,
    [req.params.id, req.usuario.organizacion_id]
  );
  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Documento no encontrado.' });
  }
  return res.json(rows[0]);
});

module.exports = router;
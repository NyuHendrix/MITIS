const express = require('express');
const Joi = require('joi');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');

const router = express.Router();
const uuidSchema = Joi.string().guid().required();

const consentSchema = Joi.object({
  usuario_id: Joi.string().guid().required(),
  finalidad: Joi.string().trim().min(1).max(500).required(),
  version_terminos: Joi.string().trim().min(1).max(100).required(),
  otorgado: Joi.boolean().required(),
});

function validateId(req, res, next) {
  const { error } = uuidSchema.validate(req.params.id);
  if (error) {
    return res.status(400).json({ mensaje: 'El identificador del consentimiento no es válido.' });
  }
  return next();
}

router.post('/', verifyJWT, rbac('admin'), validate(consentSchema), async (req, res) => {
  const { usuario_id, finalidad, version_terminos, otorgado } = req.body;
  const { rows } = await db.query(
    `INSERT INTO consentimientos (organizacion_id, usuario_id, finalidad, version_terminos, otorgado)
     SELECT $1, u.id, $3, $4, $5
     FROM usuarios u
     WHERE u.id = $2 AND u.organizacion_id = $1
     RETURNING *`,
    [req.usuario.organizacion_id, usuario_id, finalidad, version_terminos, otorgado]
  );

  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
  }
  return res.status(201).json(rows[0]);
});

router.post('/:id/revocar', verifyJWT, rbac('admin'), validateId, async (req, res) => {
  const { rows } = await db.query(
    `UPDATE consentimientos
     SET otorgado = false, fecha_revocacion = now()
     WHERE id = $1 AND organizacion_id = $2 AND otorgado = true
     RETURNING id, otorgado, fecha_revocacion`,
    [req.params.id, req.usuario.organizacion_id]
  );

  if (!rows[0]) {
    return res.status(404).json({ mensaje: 'Consentimiento no encontrado.' });
  }
  return res.json(rows[0]);
});

module.exports = router;

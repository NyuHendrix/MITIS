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
const preferenceSchema = Joi.object({
  ai_recommendations: Joi.boolean().required(),
  monthly_report: Joi.boolean().required(),
}).unknown(false);
const consentPreferences = [
  { tipo: 'ai_recommendations', finalidad: 'Recomendaciones de Breidy IA', field: 'ai_recommendations' },
  { tipo: 'monthly_report', finalidad: 'Informe mensual por correo', field: 'monthly_report' },
];

function validateId(req, res, next) {
  const { error } = uuidSchema.validate(req.params.id);
  if (error) {
    return res.status(400).json({ mensaje: 'El identificador del consentimiento no es válido.' });
  }
  return next();
}

router.get('/mios', verifyJWT, async (req, res) => {
  const { rows } = await db.query(
    `SELECT tipo, otorgado, fecha_revocacion
     FROM consentimientos
     WHERE organizacion_id = $1 AND usuario_id = $2
       AND (tipo, finalidad) IN (
         ('ai_recommendations', 'Recomendaciones de Breidy IA'),
         ('monthly_report', 'Informe mensual por correo')
       )
     ORDER BY fecha_otorgamiento DESC`,
    [req.usuario.organizacion_id, req.usuario.id]
  );
  const preferences = { ai_recommendations: false, monthly_report: false };
  const seen = new Set();
  for (const consent of rows) {
    const preference = consentPreferences.find((item) => item.tipo === consent.tipo);
    if (preference && !seen.has(preference.field)) {
      preferences[preference.field] = Boolean(consent.otorgado && !consent.fecha_revocacion);
      seen.add(preference.field);
    }
  }
  return res.json(preferences);
});

router.put('/mios', verifyJWT, async (req, res) => {
  const { error, value } = preferenceSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({ mensaje: 'Las preferencias de consentimiento no son válidas.' });
  }

  const client = await db.getClient();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;
    const user = await client.query(
      'SELECT id FROM usuarios WHERE id = $1 AND organizacion_id = $2 FOR UPDATE',
      [req.usuario.id, req.usuario.organizacion_id]
    );
    if (!user.rows[0]) {
      const missingUser = new Error('La cuenta autenticada ya no está disponible.');
      missingUser.status = 404;
      throw missingUser;
    }

    for (const preference of consentPreferences) {
      const latestResult = await client.query(
        `SELECT id, otorgado, fecha_revocacion
         FROM consentimientos
         WHERE organizacion_id = $1 AND usuario_id = $2
           AND tipo = $3 AND finalidad = $4
         ORDER BY fecha_otorgamiento DESC
         LIMIT 1
         FOR UPDATE`,
        [req.usuario.organizacion_id, req.usuario.id, preference.tipo, preference.finalidad]
      );
      const latest = latestResult.rows[0];
      const currentlyGranted = Boolean(latest?.otorgado && !latest.fecha_revocacion);
      if (value[preference.field] === currentlyGranted) continue;

      if (value[preference.field]) {
        await client.query(
          `INSERT INTO consentimientos
             (organizacion_id, usuario_id, tipo, finalidad, version_terminos, otorgado)
           VALUES ($1, $2, $3, $4, '1.0', true)`,
          [req.usuario.organizacion_id, req.usuario.id, preference.tipo, preference.finalidad]
        );
      } else {
        await client.query(
          `UPDATE consentimientos
           SET otorgado = false, fecha_revocacion = now()
           WHERE id = $1 AND organizacion_id = $2 AND usuario_id = $3`,
          [latest.id, req.usuario.organizacion_id, req.usuario.id]
        );
      }
    }

    await client.query('COMMIT');
    transactionStarted = false;
    return res.json(value);
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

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

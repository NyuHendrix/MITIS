const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const validate = require('../middlewares/validate');
const {
  GoogleWorkspaceError,
  appendSpreadsheetRows,
  sendGmailMessage,
} = require('../services/google/googleWorkspace.service');

const router = express.Router();

const cellSchema = Joi.alternatives().try(
  Joi.string().allow(''),
  Joi.number(),
  Joi.boolean(),
  Joi.valid(null)
);

const appendRowsSchema = Joi.object({
  spreadsheetId: Joi.string().pattern(/^[\w-]{10,200}$/).required(),
  range: Joi.string().trim().min(1).max(256).required(),
  values: Joi.array()
    .items(Joi.array().items(cellSchema).min(1).max(100))
    .min(1)
    .max(1000)
    .custom((rows, helpers) => (
      rows.reduce((total, row) => total + row.length, 0) > 10000
        ? helpers.error('array.max')
        : rows
    ))
    .required(),
}).required();

const sendEmailSchema = Joi.object({
  to: Joi.string().email({ tlds: { allow: false } }).max(254).required(),
  subject: Joi.string().max(250).pattern(/^[^\r\n]*$/).required(),
  text: Joi.string().min(1).max(100000).required(),
}).required();

function isRevokedAuthorization(error) {
  const providerError = error.response && error.response.data && error.response.data.error;
  return providerError === 'invalid_grant' || error.response && error.response.status === 401;
}

function handleGoogleError(error, req, res, next) {
  if (error instanceof GoogleWorkspaceError) {
    console.warn('Integración Google Workspace no disponible para el usuario.', {
      userId: req.usuario.id,
      code: error.code,
    });
    return res.status(error.status).json({ code: error.code, mensaje: error.message });
  }

  if (['TOKEN_ENCRYPTION_KEY_MISSING', 'TOKEN_ENCRYPTION_KEY_INVALID'].includes(error.code)) {
    console.error('La clave de cifrado de tokens de Google no está configurada correctamente.', {
      code: error.code,
    });
    return res.status(503).json({
      code: 'GOOGLE_TOKEN_STORAGE_NOT_CONFIGURED',
      mensaje: 'La integración de Google Workspace no está disponible en este servidor.',
    });
  }

  if (isRevokedAuthorization(error)) {
    console.error('La autorización de Google Workspace ya no es válida.', {
      userId: req.usuario.id,
      code: 'GOOGLE_AUTH_REVOKED',
    });
    return res.status(401).json({
      code: 'GOOGLE_AUTH_REVOKED',
      mensaje: 'La autorización de Google expiró o fue revocada. Vuelve a vincular la cuenta.',
    });
  }

  if (error.response) {
    console.error('Google Workspace rechazó una solicitud de automatización.', {
      userId: req.usuario.id,
      status: error.response.status,
    });
    return res.status(502).json({
      code: 'GOOGLE_API_ERROR',
      mensaje: 'Google no pudo completar la automatización. Inténtalo de nuevo más tarde.',
    });
  }

  return next(error);
}

router.post('/sheets/append', verifyJWT, validate({ body: appendRowsSchema }), async (req, res, next) => {
  try {
    const updates = await appendSpreadsheetRows({
      userId: req.usuario.id,
      ...req.body,
    });
    return res.json({ ok: true, updates });
  } catch (error) {
    return handleGoogleError(error, req, res, next);
  }
});

router.post('/gmail/send', verifyJWT, validate({ body: sendEmailSchema }), async (req, res, next) => {
  try {
    const message = await sendGmailMessage({
      userId: req.usuario.id,
      ...req.body,
    });
    return res.json({ ok: true, message });
  } catch (error) {
    return handleGoogleError(error, req, res, next);
  }
});

module.exports = router;

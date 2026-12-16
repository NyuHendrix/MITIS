const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const validate = require('../middlewares/validate');
const controller = require('../controllers/asistenteVoz.controller');

const router = express.Router();
const schema = Joi.object({
  mensaje: Joi.string().trim().min(1).max(1000).required(),
  historial: Joi.array().items(Joi.object({
    role: Joi.string().valid('user', 'assistant').required(),
    content: Joi.string().trim().min(1).max(1000).required(),
  }).unknown(false)).max(8).default([]),
}).unknown(false);

// El navegador envía el audio grabado (MediaRecorder) como cuerpo binario.
const audioBody = express.raw({
  type: ['audio/*', 'video/webm', 'application/octet-stream'],
  limit: '15mb',
});

router.post('/', verifyJWT, validate(schema), controller.conversar);
router.post('/transcribir', verifyJWT, audioBody, controller.transcribir);

module.exports = router;

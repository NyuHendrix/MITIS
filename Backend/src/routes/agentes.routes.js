const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const controller = require('../controllers/agentes.controller');
const agentes = require('../services/agentes/registro');

const router = express.Router();
const ejecutarSchema = Joi.object({
  agente: Joi.string().valid(...Object.keys(agentes)).required(),
  accion: Joi.string().trim().min(1).max(60).required(),
  parametros: Joi.object().max(30).unknown(true).default({}),
}).unknown(false);
const ejecucionesQuerySchema = Joi.object({
  agente: Joi.string().trim().min(1).max(60),
  resultado: Joi.string().valid('correcto', 'error', 'rechazado'),
  limit: Joi.number().integer().min(1).max(100).default(25),
});
const ejecucionesAgenteSchema = Joi.object({
  resultado: Joi.string().valid('correcto', 'error', 'rechazado'),
  limit: Joi.number().integer().min(1).max(100).default(25),
});
const codigoSchema = Joi.object({
  codigo: Joi.string().trim().min(1).max(60).required(),
});

router.get('/', verifyJWT, controller.listar);
router.get('/modelos', verifyJWT, controller.modelos);
router.get(
  '/ejecuciones',
  verifyJWT,
  rbac('admin', 'analista', 'auditor'),
  validate({ query: ejecucionesQuerySchema }),
  controller.listarEjecuciones
);
router.get(
  '/:codigo/ejecuciones',
  verifyJWT,
  validate({ params: codigoSchema, query: ejecucionesAgenteSchema }),
  controller.listarEjecucionesAgente
);
router.post('/ejecutar', verifyJWT, validate(ejecutarSchema), controller.ejecutarAgente);

module.exports = router;

const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const controller = require('../controllers/agentes.controller');
const agentes = require('../services/agentes/registro');
const entitlements = require('../services/ia/entitlements');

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
const providerSchema = Joi.object({
  proveedor: Joi.string().valid(...entitlements.SUPPORTED_PROVIDERS).required(),
});
const modelSettingsSchema = Joi.object({
  activo: Joi.boolean(),
  seleccionado: Joi.boolean(),
}).or('activo', 'seleccionado').unknown(false);
const tokenRequestSchema = Joi.object({
  proveedor: Joi.string().valid(...entitlements.SUPPORTED_PROVIDERS).required(),
  tokens: Joi.number().integer().min(1).max(5000000).required(),
  motivo: Joi.string().trim().min(10).max(500).required(),
}).unknown(false);

router.get('/', verifyJWT, controller.listar);
router.get('/modelos', verifyJWT, controller.modelos);
router.get(
  '/ejecuciones',
  verifyJWT,
  rbac('admin', 'analista', 'auditor'),
  validate({ query: ejecucionesQuerySchema }),
  controller.listarEjecuciones
);
router.get('/consumo', verifyJWT, async (req, res, next) => {
  try {
    return res.json(await entitlements.overview(req.usuario.organizacion_id));
  } catch (error) {
    return next(error);
  }
});
router.patch(
  '/modelos/:proveedor',
  verifyJWT,
  rbac('admin', 'pyme'),
  validate({ params: providerSchema, body: modelSettingsSchema }),
  async (req, res, next) => {
    try {
      return res.json(await entitlements.updateModel(
        req.usuario.organizacion_id,
        req.usuario.id,
        req.params.proveedor,
        {
          active: req.body.activo,
          selected: req.body.seleccionado,
        }
      ));
    } catch (error) {
      return next(error);
    }
  }
);
router.post('/solicitudes-tokens', verifyJWT, validate(tokenRequestSchema), async (req, res, next) => {
  try {
    const request = await entitlements.createTokenRequest({
      organizationId: req.usuario.organizacion_id,
      userId: req.usuario.id,
      provider: req.body.proveedor,
      tokens: req.body.tokens,
      reason: req.body.motivo,
    });
    return res.status(201).json(request);
  } catch (error) {
    return next(error);
  }
});
router.get(
  '/:codigo/ejecuciones',
  verifyJWT,
  validate({ params: codigoSchema, query: ejecucionesAgenteSchema }),
  controller.listarEjecucionesAgente
);
router.post('/ejecutar', verifyJWT, validate(ejecutarSchema), controller.ejecutarAgente);

module.exports = router;

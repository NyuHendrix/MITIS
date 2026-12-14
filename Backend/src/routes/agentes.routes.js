const express = require('express');
const Joi = require('joi');
const verifyJWT = require('../middlewares/verifyJWT');
const validate = require('../middlewares/validate');
const controller = require('../controllers/agentes.controller');
const agentes = require('../services/agentes/registro');

const router = express.Router();
const ejecutarSchema = Joi.object({
  agente: Joi.string().valid(...Object.keys(agentes)).required(),
  accion: Joi.string().trim().min(1).max(60).required(),
  parametros: Joi.object().max(30).unknown(true).default({}),
}).unknown(false);

router.get('/', verifyJWT, controller.listar);
router.get('/modelos', verifyJWT, controller.modelos);
router.post('/ejecutar', verifyJWT, validate(ejecutarSchema), controller.ejecutarAgente);

module.exports = router;

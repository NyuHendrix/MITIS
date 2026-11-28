const express = require('express');
const router = express.Router();
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const consultasController = require('../controllers/consultas.controller');
const Joi = require('joi');

const consultaSchema = Joi.object({
  pregunta: Joi.string().min(3).max(500).required(),
});

router.post(
  '/',
  verifyJWT,
  rbac('admin', 'analista'),
  validate(consultaSchema),
  consultasController.consultar
);

module.exports = router;
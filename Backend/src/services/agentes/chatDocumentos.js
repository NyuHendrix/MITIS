const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');
const ragDocumentos = require('../ia/ragDocumentos');

const esquema = Joi.object({
  pregunta: Joi.string().trim().min(3).max(1000).required(),
});

async function ejecutar({ organizacionId, accion, parametros }) {
  exigirAccion(accion, 'consultar');
  const { pregunta } = validar(esquema, parametros);
  return ragDocumentos.consultar(organizacionId, pregunta);
}

module.exports = { ejecutar };

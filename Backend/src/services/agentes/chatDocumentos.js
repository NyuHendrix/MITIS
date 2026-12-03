const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');

const esquema = Joi.object({
  pregunta: Joi.string().trim().min(3).max(1000).required(),
});

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'consultar');
  validar(esquema, parametros);
  return {
    estado: 'sin_documentos_indexados',
    respuesta: 'No hay documentos internos indexados para responder con citas verificables.',
    fuentes: [],
    aviso: 'El repositorio todavía no tiene almacenamiento, indexación ni búsqueda documental; no se consultan documentos externos.',
  };
}

module.exports = { ejecutar };

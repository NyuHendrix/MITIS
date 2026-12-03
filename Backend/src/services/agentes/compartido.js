const Joi = require('joi');

const fecha = Joi.date().iso().raw().messages({
  'date.format': 'La fecha debe usar el formato ISO (AAAA-MM-DD).',
});

function validar(schema, datos) {
  const { error, value } = schema.validate(datos, {
    abortEarly: false,
    convert: true,
    stripUnknown: true,
  });
  if (error) {
    const err = new Error(error.details.map((detail) => detail.message).join(' '));
    err.status = 400;
    throw err;
  }
  return value;
}

function exigirAccion(accion, ...permitidas) {
  if (!permitidas.includes(accion)) {
    const err = new Error(`Acción no disponible. Opciones: ${permitidas.join(', ')}.`);
    err.status = 400;
    throw err;
  }
}

function validarRango(desde, hasta) {
  if (desde > hasta) {
    const err = new Error('La fecha inicial debe ser anterior o igual a la fecha final.');
    err.status = 400;
    throw err;
  }
}

module.exports = { fecha, validar, exigirAccion, validarRango };

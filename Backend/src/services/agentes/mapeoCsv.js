const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');
const { sugerirMapeo } = require('../ia/mapeoColumnas');

const esquema = Joi.object({
  encabezados: Joi.array()
    .items(Joi.string().trim().min(1).max(120))
    .min(1)
    .max(100)
    .required(),
});

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'sugerir');
  const { encabezados } = validar(esquema, parametros);
  const resultado = sugerirMapeo(encabezados);
  return {
    mapeo: resultado.mapeo,
    faltantes: resultado.faltantes,
    sin_mapear: resultado.sin_mapear,
    modelo: resultado.modelo,
    aviso: 'Las sugerencias de mapeo son una ayuda estadística local; revise cada asignación antes de importar el archivo. No se modifica ni se almacena el CSV.',
  };
}

module.exports = { ejecutar };

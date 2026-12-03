const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');

const linea = Joi.object({
  descripcion: Joi.string().trim().min(1).max(250).required(),
  cantidad: Joi.number().positive().required(),
  precio_unitario: Joi.number().min(0).precision(4).required(),
  total: Joi.number().min(0).precision(2).required(),
});

const esquema = Joi.object({
  factura: Joi.object({
    emisor: Joi.string().trim().min(1).max(200).required(),
    identificacion_emisor: Joi.string().trim().max(40).allow('', null),
    receptor: Joi.string().trim().min(1).max(200).required(),
    numero: Joi.string().trim().min(1).max(100).required(),
    fecha: Joi.date().iso().required(),
    moneda: Joi.string().trim().length(3).uppercase().required(),
    subtotal: Joi.number().min(0).precision(2).required(),
    impuestos: Joi.number().min(0).precision(2).required(),
    total: Joi.number().min(0).precision(2).required(),
    lineas: Joi.array().items(linea).min(1).max(500).required(),
  }).required(),
});

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'validar');
  const { factura } = validar(esquema, parametros);
  const sumaLineas = factura.lineas.reduce((total, item) => total + item.total, 0);
  const totalCalculado = factura.subtotal + factura.impuestos;
  const diferencias = [];

  if (Math.abs(sumaLineas - factura.subtotal) > 0.02) {
    diferencias.push('La suma de las líneas no coincide con el subtotal declarado.');
  }
  if (Math.abs(totalCalculado - factura.total) > 0.02) {
    diferencias.push('El subtotal más los impuestos no coincide con el total declarado.');
  }
  if (factura.lineas.some((item) => Math.abs(item.cantidad * item.precio_unitario - item.total) > 0.02)) {
    diferencias.push('Una o más líneas no coinciden con cantidad por precio unitario.');
  }

  return {
    estado: diferencias.length ? 'requiere_revision' : 'validada_estructuralmente',
    diferencias,
    factura,
    persistida: false,
    aviso: 'Se valida únicamente la información estructurada recibida. La extracción OCR/XML y el registro de facturas requieren una integración de documentos y compras.',
  };
}

module.exports = { ejecutar };

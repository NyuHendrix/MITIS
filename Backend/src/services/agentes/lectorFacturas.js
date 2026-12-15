const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');
const { tieneConsentimientoIa } = require('../ia/consentimiento');
const {
  visionCompletion,
  extraerJson,
  disponibleVision,
  estadoCapacidades,
} = require('../ia/provider');

const linea = Joi.object({
  descripcion: Joi.string().trim().min(1).max(250).required(),
  cantidad: Joi.number().positive().required(),
  precio_unitario: Joi.number().min(0).precision(4).required(),
  total: Joi.number().min(0).precision(2).required(),
});

const esquemaFactura = Joi.object({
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
});

const esquema = Joi.object({
  factura: esquemaFactura.required(),
});

const esquemaExtraer = Joi.object({
  imagen_base64: Joi.string()
    .trim()
    .min(64)
    .max(10000000)
    .pattern(/^[A-Za-z0-9+/=\s]+$/)
    .required(),
  tipo_imagen: Joi.string().valid('image/jpeg', 'image/png', 'image/webp').default('image/jpeg'),
  contexto: Joi.string().trim().max(500).allow('', null),
});

const PROMPT_EXTRACCION = [
  'Eres un extractor de datos de facturas. Devuelve ÚNICAMENTE un objeto JSON válido, sin texto adicional, con este esquema:',
  '{"emisor":"string","identificacion_emisor":"string|null","receptor":"string","numero":"string","fecha":"AAAA-MM-DD","moneda":"XXX","subtotal":0,"impuestos":0,"total":0,"lineas":[{"descripcion":"string","cantidad":0,"precio_unitario":0,"total":0}]}',
  'Reglas: usa solo lo visible en la imagen; si un dato no es legible usa null o [] y no inventes valores;',
  'los números no llevan símbolos de moneda ni separadores de miles.',
].join('\n');

function validarConsistencia(factura) {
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
  return diferencias;
}

async function validarFactura(parametros) {
  const { factura } = validar(esquema, parametros);
  const diferencias = validarConsistencia(factura);

  return {
    estado: diferencias.length ? 'requiere_revision' : 'validada_estructuralmente',
    diferencias,
    factura,
    persistida: false,
    aviso: 'Se valida únicamente la información estructurada recibida. El registro de facturas requiere una integración de documentos y compras.',
  };
}

async function extraerFactura(organizacionId, usuarioId, parametros) {
  const {
    imagen_base64: imagenBase64,
    tipo_imagen: tipoImagen,
    contexto,
  } = validar(esquemaExtraer, parametros);

  if (!await disponibleVision()) {
    const error = new Error('No hay un modelo de visión configurado para extraer facturas desde imágenes.');
    error.status = 503;
    throw error;
  }

  const consentido = await tieneConsentimientoIa(organizacionId, usuarioId);
  if (!consentido) {
    return {
      estado: 'consentimiento_requerido',
      datos_extraidos: null,
      diferencias: [],
      persistida: false,
      requiere_revision_humana: true,
      aviso: 'Se requiere consentimiento para recomendaciones de IA antes de enviar la imagen a un proveedor externo.',
    };
  }

  const prompt = contexto ? `${PROMPT_EXTRACCION}\nContexto adicional: ${contexto}` : PROMPT_EXTRACCION;
  const respuesta = await visionCompletion({
    prompt,
    imagenes: [{ base64: imagenBase64.replace(/\s+/g, ''), tipo: tipoImagen }],
  });

  const datosExtraidos = extraerJson(respuesta, 'El modelo de visión no devolvió un JSON de factura válido.');
  const { error, value } = esquemaFactura.validate(datosExtraidos, {
    abortEarly: false,
    convert: true,
    stripUnknown: true,
  });
  const capacidades = estadoCapacidades();
  const base = {
    estado: 'requiere_revision',
    datos_extraidos: datosExtraidos,
    persistida: false,
    requiere_revision_humana: true,
    proveedor: capacidades.proveedor,
    modelo: capacidades.modeloVision,
  };

  if (error) {
    return {
      ...base,
      consistencia: 'esquema_incompleto',
      diferencias: error.details.map((detail) => detail.message),
      aviso: 'La extracción está incompleta o no cumple el esquema esperado; revise la imagen y corrija los datos antes de usarlos.',
    };
  }

  const diferencias = validarConsistencia(value);
  return {
    ...base,
    consistencia: diferencias.length ? 'con_diferencias' : 'validada_estructuralmente',
    factura: value,
    diferencias,
    aviso: 'Los datos provienen de una extracción automática por visión artificial y siempre requieren revisión humana; no se registran automáticamente.',
  };
}

async function ejecutar({
  organizacionId, usuarioId, accion, parametros,
}) {
  exigirAccion(accion, 'validar', 'extraer');
  if (accion === 'extraer') {
    return extraerFactura(organizacionId, usuarioId, parametros);
  }
  return validarFactura(parametros);
}

module.exports = { ejecutar, validarConsistencia };

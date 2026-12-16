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

const FLUJOS_ENTRE_AGENTES = {
  analista_margenes: [
    { agente: 'analista_reportes', nombre: 'Analista de reportes', accion: 'resumen', descripcion: 'Generar resumen ejecutivo de ventas del mismo periodo' },
    { agente: 'asistente_contable', nombre: 'Asistente contable', accion: 'cierre_preliminar', descripcion: 'Preparar borrador de cierre contable con estos márgenes' },
    { agente: 'generador_multimedia', nombre: 'Pulso sereno', accion: 'generar_resumen', descripcion: 'Crear resumen visual y pronóstico del periodo' },
  ],
  analista_reportes: [
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Calcular rentabilidad y margen bruto del periodo' },
    { agente: 'generador_multimedia', nombre: 'Pulso sereno', accion: 'generar_resumen', descripcion: 'Convertir reporte en resumen visual ejecutivo' },
    { agente: 'asistente_contable', nombre: 'Asistente contable', accion: 'cierre_preliminar', descripcion: 'Llevar totales al borrador de cierre contable' },
  ],
  lector_facturas: [
    { agente: 'asistente_contable', nombre: 'Asistente contable', accion: 'cierre_preliminar', descripcion: 'Incluir en borrador de cierre contable' },
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Evaluar impacto en márgenes y costos' },
    { agente: 'cumplimiento', nombre: 'Asistente de cumplimiento', accion: 'consultar_estado', descripcion: 'Verificar estado de cumplimiento y consentimientos' },
  ],
  mapeo_csv: [
    { agente: 'analista_reportes', nombre: 'Analista de reportes', accion: 'resumen', descripcion: 'Resumir ventas tras mapear el archivo' },
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Analizar márgenes de las ventas importadas' },
  ],
  chat_documentos: [
    { agente: 'cumplimiento', nombre: 'Asistente de cumplimiento', accion: 'consultar_estado', descripcion: 'Validar políticas y consentimientos relacionados' },
    { agente: 'asistente_soporte', nombre: 'Soporte al cliente', accion: 'responder', descripcion: 'Consultar preguntas frecuentes sobre este tema' },
  ],
  asistente_contable: [
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Desglosar márgenes por producto' },
    { agente: 'analista_reportes', nombre: 'Analista de reportes', accion: 'resumen', descripcion: 'Ver detalle de ventas por canal y periodo' },
    { agente: 'cumplimiento', nombre: 'Asistente de cumplimiento', accion: 'consultar_estado', descripcion: 'Revisar cumplimiento normativo del periodo' },
  ],
  cumplimiento: [
    { agente: 'chat_documentos', nombre: 'Chat RAG de documentos', accion: 'consultar', descripcion: 'Buscar respaldo en políticas internas' },
    { agente: 'asistente_contable', nombre: 'Asistente contable', accion: 'cierre_preliminar', descripcion: 'Revisar cierre preliminar de la organización' },
  ],
  generador_multimedia: [
    { agente: 'analista_reportes', nombre: 'Analista de reportes', accion: 'resumen', descripcion: 'Profundizar en el reporte de ventas' },
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Revisar márgenes detrás del pronóstico' },
  ],
  asistente_soporte: [
    { agente: 'chat_documentos', nombre: 'Chat RAG de documentos', accion: 'consultar', descripcion: 'Buscar en la documentación interna' },
    { agente: 'breidy', nombre: 'Breidy', accion: 'interpretar', descripcion: 'Orquestar consulta con otro agente especialista' },
  ],
  breidy: [
    { agente: 'analista_reportes', nombre: 'Analista de reportes', accion: 'resumen', descripcion: 'Ver resumen de ventas' },
    { agente: 'analista_margenes', nombre: 'Analista de márgenes', accion: 'analizar', descripcion: 'Analizar márgenes' },
    { agente: 'asistente_contable', nombre: 'Asistente contable', accion: 'cierre_preliminar', descripcion: 'Preparar cierre contable' },
  ],
};

function sugerirSiguientesPasos(agenteActual, { parametros = {} } = {}) {
  const flujos = FLUJOS_ENTRE_AGENTES[agenteActual] || [];
  const rango = {};
  if (parametros.desde) rango.desde = parametros.desde;
  if (parametros.hasta) rango.hasta = parametros.hasta;

  return flujos.map((item) => ({
    ...item,
    parametros: { ...rango },
  }));
}

module.exports = { fecha, validar, exigirAccion, validarRango, sugerirSiguientesPasos };

const consultaDeterminista = require('../consultaDeterminista.service');
const { validar, exigirAccion } = require('./compartido');
const Joi = require('joi');

const esquemaAgente = Joi.object({
  pregunta: Joi.string().trim().min(3).max(1000).required(),
  desde: Joi.date().iso().raw(),
  hasta: Joi.date().iso().raw(),
  usuario_id: Joi.string().guid({ version: ['uuidv4', 'uuidv5'] }),
  finalidad: Joi.string().trim().min(1).max(500),
  factura: Joi.object().unknown(true),
});

const destinos = [
  { agente: 'asistente_contable', accion: 'cierre_preliminar', temas: ['contable', 'contador', 'cierre', 'utilidad', 'costo'] },
  { agente: 'analista_margenes', accion: 'analizar', temas: ['margen', 'rentabilidad'] },
  { agente: 'analista_reportes', accion: 'resumen', temas: ['reporte', 'resumen', 'ventas'] },
  { agente: 'lector_facturas', accion: 'validar', temas: ['factura', 'comprobante'] },
  { agente: 'chat_documentos', accion: 'consultar', temas: ['documento', 'manual', 'política'] },
  { agente: 'generador_multimedia', accion: 'generar_resumen', temas: ['imagen', 'visual', 'compartir'] },
  { agente: 'asistente_soporte', accion: 'responder', temas: ['ayuda', 'soporte', 'cómo'] },
  { agente: 'cumplimiento', accion: 'consultar_estado', temas: ['consentimiento', 'retención', 'cumplimiento'] },
];

async function ejecutar({ accion, parametros }) {
  exigirAccion(accion, 'interpretar');
  const entrada = validar(esquemaAgente, parametros);
  const preguntaNormalizada = entrada.pregunta.toLocaleLowerCase('es');
  const destino = destinos.find((item) => item.temas.some((tema) => preguntaNormalizada.includes(tema)));

  if (!destino) {
    return {
      intencion: 'no_identificada',
      mensaje: 'No pude determinar el agente apropiado. Reformule la pregunta o indique el tipo de tarea.',
    };
  }

  const parametrosDelegados = {};
  if (entrada.desde) parametrosDelegados.desde = entrada.desde;
  if (entrada.hasta) parametrosDelegados.hasta = entrada.hasta;
  const fechas = entrada.pregunta.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
  if (!parametrosDelegados.desde && fechas.length >= 2) parametrosDelegados.desde = fechas[0];
  if (!parametrosDelegados.hasta && fechas.length >= 2) parametrosDelegados.hasta = fechas[1];
  if (destino.agente === 'chat_documentos' || destino.agente === 'asistente_soporte') {
    parametrosDelegados.pregunta = entrada.pregunta;
  }
  if (destino.agente === 'cumplimiento') {
    if (entrada.usuario_id) parametrosDelegados.usuario_id = entrada.usuario_id;
    if (entrada.finalidad) parametrosDelegados.finalidad = entrada.finalidad;
  }
  if (destino.agente === 'lector_facturas' && entrada.factura) {
    parametrosDelegados.factura = entrada.factura;
  }

  const accionDelegada = destino.agente === 'asistente_contable'
    && (!parametrosDelegados.desde || !parametrosDelegados.hasta)
    ? 'alcance'
    : destino.accion;

  return {
    intencion: accionDelegada,
    delegacion: {
      agente: destino.agente,
      accion: accionDelegada,
      parametros: parametrosDelegados,
    },
  };
}

async function procesarConsulta(organizacionId, pregunta) {
  const normalizada = pregunta.toLocaleLowerCase('es');
  const fechas = pregunta.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
  let intencion;
  let parametros = {};

  if (normalizada.includes('margen')) {
    intencion = 'margen_por_producto';
  } else if (normalizada.includes('más vendido') || normalizada.includes('mas vendido')) {
    intencion = 'productos_mas_vendidos';
    const limite = normalizada.match(/\b(?:top|limite|límite)\s*(\d{1,2})\b/);
    parametros.limite = limite ? Math.min(Number(limite[1]), 50) : 10;
  } else if (normalizada.includes('vendedor')) {
    intencion = 'ventas_por_vendedor';
  } else if (normalizada.includes('tendencia') || normalizada.includes('mensual')) {
    intencion = 'tendencia_mensual';
    const anio = normalizada.match(/\b20\d{2}\b/);
    if (anio) parametros.anio = Number(anio[0]);
  } else if (normalizada.includes('venta') || normalizada.includes('reporte')) {
    intencion = 'ventas_por_periodo';
  }

  if (intencion === 'ventas_por_periodo' || intencion === 'ventas_por_vendedor') {
    if (fechas.length < 2) {
      return {
        modo: 'determinista',
        mensaje: 'Indique las fechas inicial y final en formato AAAA-MM-DD.',
      };
    }
    [parametros.desde, parametros.hasta] = fechas;
  }

  if (!intencion) {
    return {
      modo: 'determinista',
      mensaje: 'No se pudo determinar la consulta solicitada. Puede preguntar por ventas, productos más vendidos, márgenes, vendedores o tendencias.',
    };
  }

  let datos;

  switch (intencion) {
    case 'ventas_por_periodo':
      datos = await consultaDeterminista.ventasPorPeriodo(
        organizacionId,
        parametros.desde,
        parametros.hasta
      );
      break;
    case 'productos_mas_vendidos':
      datos = await consultaDeterminista.productosMasVendidos(
        organizacionId,
        parametros.limite
      );
      break;
    case 'margen_por_producto':
      datos = await consultaDeterminista.margenPorProducto(organizacionId);
      break;
    case 'ventas_por_vendedor':
      datos = await consultaDeterminista.ventasPorVendedor(
        organizacionId,
        parametros.desde,
        parametros.hasta
      );
      break;
    case 'tendencia_mensual':
      datos = await consultaDeterminista.tendenciaMensual(
        organizacionId,
        parametros.anio
      );
      break;
    default:
      return {
        modo: 'determinista',
        aviso: 'Intención no reconocida. Se muestran las consultas base disponibles.',
        mensaje: 'No se pudo determinar la consulta solicitada.',
      };
  }

  return {
    modo: 'determinista',
    intencion,
    datos,
    evidence_json: { fuente: 'PostgreSQL', tablas: ['ventas', 'productos', 'usuarios'], consulta: intencion },
  };
}

module.exports = { procesarConsulta, ejecutar };
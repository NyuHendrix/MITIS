const { ClasificadorNaiveBayes } = require('./modelosLocal/naiveBayes');

const MODELO = 'local:naive-bayes-intenciones-v1';
const UMBRAL_CONFIANZA = 0.2;

const ejemplosAgentes = [
  // asistente_contable
  { categoria: 'asistente_contable', texto: '¿Qué tareas hace un contador público autorizado?' },
  { categoria: 'asistente_contable', texto: 'que funciones tiene el asistente contable' },
  { categoria: 'asistente_contable', texto: 'necesito un borrador de cierre contable del periodo' },
  { categoria: 'asistente_contable', texto: 'cual es el alcance del contador en mitis' },
  { categoria: 'asistente_contable', texto: 'el asistente contable prepara estados financieros' },
  { categoria: 'asistente_contable', texto: 'duda sobre el cierre contable mensual' },
  { categoria: 'asistente_contable', texto: 'quien puede firmar los estados financieros' },
  // analista_margenes
  { categoria: 'analista_margenes', texto: 'cual es el margen de ganancia por producto' },
  { categoria: 'analista_margenes', texto: 'analiza la rentabilidad de mis productos' },
  { categoria: 'analista_margenes', texto: 'quiero ver el margen bruto del periodo' },
  { categoria: 'analista_margenes', texto: 'que productos tienen mejor margen' },
  { categoria: 'analista_margenes', texto: 'margen porcentual por producto del mes' },
  { categoria: 'analista_margenes', texto: 'calcula la rentabilidad por producto' },
  { categoria: 'analista_margenes', texto: 'como van los margenes de venta' },
  // analista_reportes
  { categoria: 'analista_reportes', texto: 'resume las ventas del periodo' },
  { categoria: 'analista_reportes', texto: 'dame un resumen de ventas del mes pasado' },
  { categoria: 'analista_reportes', texto: 'reporte de ventas por producto y canal' },
  { categoria: 'analista_reportes', texto: 'cuanto vendi en el periodo' },
  { categoria: 'analista_reportes', texto: 'necesito el narrador de reportes' },
  { categoria: 'analista_reportes', texto: 'resumen de ingresos y unidades vendidas' },
  { categoria: 'analista_reportes', texto: 'genera el reporte de ventas' },
  // lector_facturas
  { categoria: 'lector_facturas', texto: 'valida esta factura de compra' },
  { categoria: 'lector_facturas', texto: 'revisa los datos del comprobante electronico' },
  { categoria: 'lector_facturas', texto: 'la factura tiene un error en el total' },
  { categoria: 'lector_facturas', texto: 'valida el comprobante recibido' },
  { categoria: 'lector_facturas', texto: 'necesito revisar una factura' },
  { categoria: 'lector_facturas', texto: 'extrae los datos de esta factura' },
  { categoria: 'lector_facturas', texto: 'la factura no cuadra con el subtotal' },
  // chat_documentos
  { categoria: 'chat_documentos', texto: 'consulta mi manual interno de politicas' },
  { categoria: 'chat_documentos', texto: 'que dice el documento sobre vacaciones' },
  { categoria: 'chat_documentos', texto: 'busca en los documentos internos de la empresa' },
  { categoria: 'chat_documentos', texto: 'pregunta al chat de documentos' },
  { categoria: 'chat_documentos', texto: 'que establece la politica interna de compras' },
  { categoria: 'chat_documentos', texto: 'tengo dudas sobre un documento autorizado' },
  // generador_multimedia
  { categoria: 'generador_multimedia', texto: 'prepara un resumen visual para compartir' },
  { categoria: 'generador_multimedia', texto: 'genera una imagen con los indicadores del mes' },
  { categoria: 'generador_multimedia', texto: 'quiero una visualizacion compartible de ventas' },
  { categoria: 'generador_multimedia', texto: 'crea una tarjeta visual del pulso sereno' },
  { categoria: 'generador_multimedia', texto: 'prepara el pulso operativo para compartir' },
  // asistente_soporte
  { categoria: 'asistente_soporte', texto: 'necesito ayuda con la aplicacion' },
  { categoria: 'asistente_soporte', texto: 'como funciona el soporte de mitis' },
  { categoria: 'asistente_soporte', texto: 'no puedo iniciar sesion en la plataforma' },
  { categoria: 'asistente_soporte', texto: 'olvide mi contrasena de acceso' },
  { categoria: 'asistente_soporte', texto: 'donde cambio la configuracion de mi cuenta' },
  { categoria: 'asistente_soporte', texto: 'tengo un problema tecnico con la pantalla' },
  { categoria: 'asistente_soporte', texto: 'donde registro una venta' },
  { categoria: 'asistente_soporte', texto: 'como cargo un archivo csv' },
  // cumplimiento
  { categoria: 'cumplimiento', texto: 'consulta el estado de los consentimientos' },
  { categoria: 'cumplimiento', texto: 'que politicas de retencion de datos aplican' },
  { categoria: 'cumplimiento', texto: 'necesito revisar el cumplimiento legal de la organizacion' },
  { categoria: 'cumplimiento', texto: 'quien revoco su consentimiento' },
  { categoria: 'cumplimiento', texto: 'estado de las solicitudes de datos personales' },
  { categoria: 'cumplimiento', texto: 'auditar los consentimientos otorgados' },
  // mapeo_csv
  { categoria: 'mapeo_csv', texto: 'sugiere el mapeo de columnas de mi csv' },
  { categoria: 'mapeo_csv', texto: 'como mapeo las columnas de un archivo csv' },
  { categoria: 'mapeo_csv', texto: 'tengo un archivo de ventas en csv para importar' },
  { categoria: 'mapeo_csv', texto: 'ayuda con el mapeo csv de encabezados' },
  { categoria: 'mapeo_csv', texto: 'subir un csv con nombres de columna raros' },
  { categoria: 'mapeo_csv', texto: 'como importo mis ventas desde un csv' },
];

const ejemplosConsultas = [
  { categoria: 'ventas_por_periodo', texto: 'cuales fueron las ventas del periodo' },
  { categoria: 'ventas_por_periodo', texto: 'cuanto vendi entre el 2026-01-01 y el 2026-01-31' },
  { categoria: 'ventas_por_periodo', texto: 'reporte de ventas del periodo' },
  { categoria: 'ventas_por_periodo', texto: 'resumen de ventas del rango de fechas' },
  { categoria: 'ventas_por_periodo', texto: 'ventas registradas en el rango de fechas' },
  { categoria: 'ventas_por_periodo', texto: 'ingresos por ventas del periodo' },
  { categoria: 'productos_mas_vendidos', texto: 'cual fue el producto mas vendido en noviembre' },
  { categoria: 'productos_mas_vendidos', texto: 'productos mas vendidos' },
  { categoria: 'productos_mas_vendidos', texto: 'top 5 productos mas vendidos' },
  { categoria: 'productos_mas_vendidos', texto: 'que producto vendi mas este mes' },
  { categoria: 'productos_mas_vendidos', texto: 'ranking de productos por unidades vendidas' },
  { categoria: 'productos_mas_vendidos', texto: 'lista de los productos mas vendidos' },
  { categoria: 'margen_por_producto', texto: 'margen por producto' },
  { categoria: 'margen_por_producto', texto: 'cual es el margen de ganancia de cada producto' },
  { categoria: 'margen_por_producto', texto: 'rentabilidad por producto' },
  { categoria: 'margen_por_producto', texto: 'margen porcentual de los productos' },
  { categoria: 'margen_por_producto', texto: 'que productos tienen mejor margen' },
  { categoria: 'ventas_por_vendedor', texto: 'ventas por vendedor' },
  { categoria: 'ventas_por_vendedor', texto: 'quien vendio mas en el periodo' },
  { categoria: 'ventas_por_vendedor', texto: 'total vendido por cada vendedor' },
  { categoria: 'ventas_por_vendedor', texto: 'ranking de vendedores por ventas' },
  { categoria: 'ventas_por_vendedor', texto: 'cuanto vendio cada vendedor' },
  { categoria: 'tendencia_mensual', texto: 'tendencia mensual de ventas' },
  { categoria: 'tendencia_mensual', texto: 'ventas por mes del 2026' },
  { categoria: 'tendencia_mensual', texto: 'como evolucionaron las ventas cada mes' },
  { categoria: 'tendencia_mensual', texto: 'evolucion mensual de los ingresos' },
  { categoria: 'tendencia_mensual', texto: 'grafico de ventas mensuales del anio' },
];

const clasificadorAgentes = new ClasificadorNaiveBayes().entrenar(ejemplosAgentes);
const clasificadorConsultas = new ClasificadorNaiveBayes().entrenar(ejemplosConsultas);

function clasificarCon(clasificador, texto) {
  const resultado = clasificador.clasificar(texto);
  if (!resultado.categoria
    || resultado.coincidencias < 1
    || resultado.confianza < UMBRAL_CONFIANZA) {
    return {
      categoria: null,
      confianza: resultado.confianza,
      probabilidades: resultado.probabilidades,
      coincidencias: resultado.coincidencias,
    };
  }
  return resultado;
}

function clasificarAgente(pregunta) {
  const resultado = clasificarCon(clasificadorAgentes, pregunta);
  return { agente: resultado.categoria, confianza: resultado.confianza };
}

function clasificarConsulta(pregunta) {
  const resultado = clasificarCon(clasificadorConsultas, pregunta);
  return { intencion: resultado.categoria, confianza: resultado.confianza };
}

function descripcion() {
  return {
    modelo: MODELO,
    umbral_confianza: UMBRAL_CONFIANZA,
    categorias_agentes: clasificadorAgentes.categorias(),
    categorias_consultas: clasificadorConsultas.categorias(),
    ejemplos_agentes: ejemplosAgentes.length,
    ejemplos_consultas: ejemplosConsultas.length,
  };
}

module.exports = {
  MODELO,
  UMBRAL_CONFIANZA,
  ejemplosAgentes,
  ejemplosConsultas,
  clasificarAgente,
  clasificarConsulta,
  descripcion,
};

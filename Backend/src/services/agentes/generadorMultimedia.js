const Joi = require('joi');
const reportes = require('./analistaReportes');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');
const consultaDeterminista = require('../consultaDeterminista.service');
const { pronosticarSerie } = require('../ia/modelosLocal/pronostico');
const { disponibleImagen, generarImagen } = require('../ia/provider');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
  incluir_imagen: Joi.boolean().default(false),
});

async function ejecutar(contexto) {
  exigirAccion(contexto.accion, 'generar_resumen');
  const {
    desde,
    hasta,
    incluir_imagen: incluirImagen,
  } = validar(esquema, contexto.parametros);
  validarRango(desde, hasta);

  const informe = await reportes.ejecutar({
    ...contexto,
    accion: 'resumen',
    parametros: { desde, hasta },
  });
  const serieDiaria = await consultaDeterminista.ventasPorPeriodo(contexto.organizacionId, desde, hasta);
  const pronostico = pronosticarSerie(serieDiaria.map((fila) => Number(fila.total)), { horizonte: 3 });

  const resultado = {
    estado: 'generado',
    tipo: 'visualizacion_compartible',
    periodo: informe.periodo,
    titulo: `Resumen de ventas: ${desde} a ${hasta}`,
    indicadores: informe.totales,
    series: informe.desglose.map((fila) => ({
      etiqueta: [fila.producto || 'Sin producto', fila.canal || 'Sin canal'].join(' · '),
      ingresos: Number(fila.ingresos),
    })),
    pronostico,
    formato: 'JSON para que el cliente genere una tarjeta visual.',
    aviso: pronostico.confiable
      ? 'El pronóstico es una extrapolación lineal local de los totales diarios del periodo; úselo como referencia, no como una garantía.'
      : 'El pronóstico es una extrapolación lineal local con pocos datos o baja bondad de ajuste; interpretarlo con cautela.',
  };

  if (!incluirImagen) {
    return resultado;
  }

  if (!await disponibleImagen()) {
    return {
      ...resultado,
      estado: 'imagen_no_disponible',
      aviso: `${resultado.aviso} No hay un modelo de imagen configurado, por lo que se devuelve solo el JSON.`,
    };
  }

  const promptImagen = [
    'Tarjeta visual sobria para una organización, fondo claro, tipografía legible.',
    `Título: ${resultado.titulo}.`,
    `Ingresos totales: ${resultado.indicadores.ingresos}.`,
    `Unidades vendidas: ${resultado.indicadores.unidades}.`,
    `Tendencia del pronóstico: ${pronostico.tendencia}.`,
    'No incluyas logotipos, cifras adicionales ni texto inventado.',
  ].join(' ');

  const imagen = await generarImagen(promptImagen, { proveedor: contexto.proveedor });
  return {
    ...resultado,
    estado: 'generado_con_imagen',
    imagen: {
      proveedor: imagen.proveedor,
      modelo: imagen.modelo,
      b64_json: imagen.b64_json,
      url: imagen.url,
    },
    formato: 'JSON con tarjeta visual generada por el proveedor de imagen.',
  };
}

module.exports = { ejecutar };

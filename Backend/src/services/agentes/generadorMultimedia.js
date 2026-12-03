const Joi = require('joi');
const reportes = require('./analistaReportes');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
});

async function ejecutar(contexto) {
  exigirAccion(contexto.accion, 'generar_resumen');
  const { desde, hasta } = validar(esquema, contexto.parametros);
  validarRango(desde, hasta);

  const informe = await reportes.ejecutar({
    ...contexto,
    accion: 'resumen',
    parametros: { desde, hasta },
  });

  return {
    tipo: 'visualizacion_compartible',
    periodo: informe.periodo,
    titulo: `Resumen de ventas: ${desde} a ${hasta}`,
    indicadores: informe.totales,
    series: informe.desglose.map((fila) => ({
      etiqueta: [fila.producto || 'Sin producto', fila.canal || 'Sin canal'].join(' · '),
      ingresos: Number(fila.ingresos),
    })),
    formato: 'JSON para que el cliente genere una tarjeta visual; no se genera un archivo de imagen.',
  };
}

module.exports = { ejecutar };

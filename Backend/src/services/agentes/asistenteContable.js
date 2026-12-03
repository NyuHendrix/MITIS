const Joi = require('joi');
const db = require('../../config/db');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
});

async function ejecutar({ organizacionId, accion, parametros }) {
  exigirAccion(accion, 'cierre_preliminar', 'alcance');

  if (accion === 'alcance') {
    return {
      rol: 'asistente_contable',
      tareas_apoyadas: [
        'Resumen de ventas por periodo y comparación con costos directos registrados.',
        'Cálculo aritmético de ingresos, costo directo y margen bruto.',
        'Identificación de ventas sin costo registrado y datos incompletos.',
        'Preparación de un borrador de cierre para revisión profesional.',
      ],
      tareas_no_disponibles: [
        'Contabilidad de partida doble, libro diario/mayor, cuentas por cobrar/pagar y conciliación bancaria.',
        'Registro de compras, gastos, activos, nómina, inventario y depreciación.',
        'Cálculo/liquidación de impuestos, declaraciones, firma o presentación ante Hacienda.',
        'Dictámenes, auditorías, certificaciones y firma profesional.',
      ],
      dependencias_faltantes: [
        'El esquema solo contiene registros de ventas y costos unitarios; no tiene libros contables ni compras/gastos.',
        'No hay datos de impuestos por factura, pagos, bancos, nómina, activos ni configuración fiscal de la organización.',
      ],
      aviso: 'Es un asistente informativo; no es un contador público autorizado, no sustituye su criterio ni ejecuta actos reservados a un profesional habilitado.',
    };
  }

  const { desde, hasta } = validar(esquema, parametros);
  validarRango(desde, hasta);
  const { rows } = await db.query(
    `SELECT COUNT(*) AS cantidad_ventas,
            COALESCE(SUM(precio_total), 0) AS ingresos_registrados,
            COALESCE(SUM(cantidad * costo_unitario), 0) AS costo_directo_conocido,
            COUNT(*) FILTER (WHERE costo_unitario IS NULL) AS ventas_sin_costo
     FROM ventas
     WHERE organizacion_id = $1 AND fecha BETWEEN $2::date AND $3::date`,
    [organizacionId, desde, hasta]
  );

  const total = rows[0];
  const ingresos = Number(total.ingresos_registrados);
  const costo = Number(total.costo_directo_conocido);
  const margen = Number((ingresos - costo).toFixed(2));

  return {
    tipo: 'borrador_cierre_contable',
    periodo: { desde, hasta },
    datos: {
      cantidad_ventas: Number(total.cantidad_ventas),
      ingresos_registrados: ingresos,
      costo_directo_conocido: costo,
      margen_bruto_conocido: margen,
      margen_porcentual_conocido: ingresos === 0 ? null : Number(((margen / ingresos) * 100).toFixed(2)),
      ventas_sin_costo: Number(total.ventas_sin_costo),
    },
    limitaciones: [
      'No representa utilidad neta ni saldo contable: no se incluyen gastos, compras, impuestos, cobros ni ajustes.',
      'El costo directo se calcula solo con costos capturados en cada venta; las ventas sin costo pueden subestimar el costo real.',
      'No se prepara ni presenta una declaración fiscal o estado financiero legal.',
    ],
    revision_profesional_requerida: true,
  };
}

module.exports = { ejecutar };

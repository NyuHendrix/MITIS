const Joi = require('joi');
const db = require('../../config/db');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
});

async function ejecutar({ organizacionId, accion, parametros, colaborar }) {
  exigirAccion(accion, 'cierre_preliminar', 'cierre_completo', 'alcance');

  if (accion === 'alcance') {
    return {
      rol: 'asistente_contable',
      tareas_apoyadas: [
        'Resumen de ventas por periodo y comparación con costos directos registrados.',
        'Lectura del balance de comprobación de los asientos contabilizados.',
        'Cálculo aritmético de ingresos, costo directo y margen bruto.',
        'Identificación de ventas sin costo registrado y datos incompletos.',
        'Preparación de un borrador de cierre para revisión profesional.',
      ],
      tareas_no_disponibles: [
        'Registro o contabilización de asientos, comprobantes, pagos, movimientos bancarios y nómina desde la API.',
        'Conciliación bancaria, cálculo de depreciación y liquidación de planillas.',
        'Cálculo/liquidación de impuestos, declaraciones, firma o presentación ante Hacienda.',
        'Dictámenes, auditorías, certificaciones y firma profesional.',
      ],
      dependencias_faltantes: [
        'Las tablas contables ya existen, pero todavía no hay endpoints ni procesos que las alimenten y validen.',
        'Los cálculos fiscales y de nómina requieren reglas vigentes y revisión profesional para la jurisdicción de la organización.',
      ],
      aviso: 'Es un asistente informativo; no es un contador público autorizado, no sustituye su criterio ni ejecuta actos reservados a un profesional habilitado.',
    };
  }

  const { desde, hasta } = validar(esquema, parametros);
  validarRango(desde, hasta);

  if (accion === 'cierre_completo') {
    const [base, margenes, reportes] = await Promise.all([
      ejecutar({ organizacionId, accion: 'cierre_preliminar', parametros: { desde, hasta } }),
      colaborar ? colaborar('analista_margenes', 'analizar', { desde, hasta }).catch((e) => ({ error: e.message })) : null,
      colaborar ? colaborar('analista_reportes', 'resumen', { desde, hasta }).catch((e) => ({ error: e.message })) : null,
    ]);
    return {
      ...base,
      accion: 'cierre_completo',
      colaboracion: {
        analista_margenes: margenes,
        analista_reportes: reportes,
      },
    };
  }
  const [ventasResult, balanceResult] = await Promise.all([
    db.query(
    `SELECT COUNT(*) AS cantidad_ventas,
            COALESCE(SUM(precio_total), 0) AS ingresos_registrados,
            COALESCE(SUM(cantidad * costo_unitario), 0) AS costo_directo_conocido,
            COUNT(*) FILTER (WHERE costo_unitario IS NULL) AS ventas_sin_costo
     FROM ventas
     WHERE organizacion_id = $1 AND fecha BETWEEN $2::date AND $3::date`,
    [organizacionId, desde, hasta]
    ),
    db.query(
      `SELECT cuenta.codigo, cuenta.nombre, cuenta.tipo, cuenta.naturaleza,
              SUM(linea.debe) AS debe, SUM(linea.haber) AS haber
       FROM contabilidad_asientos AS asiento
       JOIN contabilidad_lineas_asiento AS linea
         ON linea.asiento_id = asiento.id
        AND linea.organizacion_id = asiento.organizacion_id
       JOIN contabilidad_cuentas AS cuenta
         ON cuenta.id = linea.cuenta_id
        AND cuenta.organizacion_id = linea.organizacion_id
       WHERE asiento.organizacion_id = $1
         AND asiento.fecha_asiento BETWEEN $2::date AND $3::date
         AND asiento.estado = 'contabilizado'
       GROUP BY cuenta.id, cuenta.codigo, cuenta.nombre, cuenta.tipo, cuenta.naturaleza
       ORDER BY cuenta.codigo`,
      [organizacionId, desde, hasta]
    ),
  ]);

  const total = ventasResult.rows[0];
  const ingresos = Number(total.ingresos_registrados);
  const costo = Number(total.costo_directo_conocido);
  const margen = Number((ingresos - costo).toFixed(2));
  const cuentas = balanceResult.rows.map((cuenta) => {
    const debe = Number(cuenta.debe);
    const haber = Number(cuenta.haber);
    return {
      ...cuenta,
      debe,
      haber,
      saldo: Number((cuenta.naturaleza === 'deudora' ? debe - haber : haber - debe).toFixed(4)),
    };
  });
  const sumasDiario = cuentas.reduce((sumas, cuenta) => {
    sumas.debe += cuenta.debe;
    sumas.haber += cuenta.haber;
    return sumas;
  }, { debe: 0, haber: 0 });
  const totalDebe = Number(sumasDiario.debe.toFixed(4));
  const totalHaber = Number(sumasDiario.haber.toFixed(4));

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
    balance_contable: {
      cuentas,
      totales: {
        debe: totalDebe,
        haber: totalHaber,
      },
      balanceado: cuentas.length > 0 && totalDebe === totalHaber,
      sin_movimientos: cuentas.length === 0,
    },
    aviso: 'Las ventas operativas y los asientos contables se presentan por separado; el sistema todavía no los concilia ni contabiliza automáticamente.',
    limitaciones: [
      'No representa utilidad neta ni saldo contable: no se incluyen gastos, compras, impuestos, cobros ni ajustes.',
      'El costo directo se calcula solo con costos capturados en cada venta; las ventas sin costo pueden subestimar el costo real.',
      'No se prepara ni presenta una declaración fiscal o estado financiero legal.',
    ],
    revision_profesional_requerida: true,
  };
}

module.exports = { ejecutar };

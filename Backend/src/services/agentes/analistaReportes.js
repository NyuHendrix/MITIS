const Joi = require('joi');
const db = require('../../config/db');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
});

async function ejecutar({ organizacionId, accion, parametros }) {
  exigirAccion(accion, 'resumen');
  const { desde, hasta } = validar(esquema, parametros);
  validarRango(desde, hasta);

  const { rows } = await db.query(
    `SELECT p.nombre AS producto, c.nombre AS canal,
            COUNT(*) AS cantidad_ventas,
            SUM(v.cantidad) AS unidades,
            SUM(v.precio_total) AS ingresos,
            SUM(v.cantidad * v.costo_unitario) AS costo_directo,
            COUNT(*) FILTER (WHERE v.costo_unitario IS NULL) AS ventas_sin_costo
     FROM ventas v
     LEFT JOIN productos p
       ON p.id = v.producto_id AND p.organizacion_id = v.organizacion_id
     LEFT JOIN canales c ON c.id_canal = v.canal_id
     WHERE v.organizacion_id = $1 AND v.fecha BETWEEN $2::date AND $3::date
     GROUP BY p.nombre, c.nombre
     ORDER BY SUM(v.precio_total) DESC`,
    [organizacionId, desde, hasta]
  );

  const desglose = rows.map((row) => {
    const { costo_directo: costoRegistrado, ...campos } = row;
    const ingresos = Number(row.ingresos);
    const costoConocido = costoRegistrado === null ? 0 : Number(costoRegistrado);
    const ventasSinCosto = Number(row.ventas_sin_costo);
    const margenConocido = Number((ingresos - costoConocido).toFixed(2));
    return {
      ...campos,
      cantidad_ventas: Number(row.cantidad_ventas),
      unidades: Number(row.unidades),
      ingresos,
      costo_directo_conocido: costoConocido,
      margen_bruto_conocido: margenConocido,
      margen_bruto: ventasSinCosto > 0 ? null : margenConocido,
      ventas_sin_costo: ventasSinCosto,
    };
  });

  const total = desglose.reduce((acc, row) => {
    acc.cantidad_ventas += row.cantidad_ventas;
    acc.unidades += row.unidades;
    acc.ingresos += row.ingresos;
    acc.ventas_sin_costo += row.ventas_sin_costo;
    acc.costo_directo_conocido += row.costo_directo_conocido;
    return acc;
  }, {
    cantidad_ventas: 0,
    unidades: 0,
    ingresos: 0,
    costo_directo_conocido: 0,
    ventas_sin_costo: 0,
  });
  const margenConocido = Number((total.ingresos - total.costo_directo_conocido).toFixed(2));

  return {
    periodo: { desde, hasta },
    totales: {
      ...total,
      ingresos: Number(total.ingresos.toFixed(2)),
      costo_directo_conocido: Number(total.costo_directo_conocido.toFixed(2)),
      margen_bruto_conocido: margenConocido,
      margen_bruto: total.ventas_sin_costo > 0 ? null : margenConocido,
    },
    desglose,
    formato: 'JSON; el servicio actual no genera ni almacena archivos PDF.',
  };
}

module.exports = { ejecutar };

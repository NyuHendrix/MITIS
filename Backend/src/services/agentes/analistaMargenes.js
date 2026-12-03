const db = require('../../config/db');
const Joi = require('joi');
const { fecha, validar, exigirAccion, validarRango } = require('./compartido');

const esquema = Joi.object({
  desde: fecha.required(),
  hasta: fecha.required(),
});

async function ejecutar({ organizacionId, accion, parametros }) {
  exigirAccion(accion, 'analizar');
  const { desde, hasta } = validar(esquema, parametros);
  validarRango(desde, hasta);

  const { rows } = await db.query(
    `SELECT p.id AS producto_id, p.nombre AS producto,
            SUM(v.cantidad) AS unidades,
            SUM(v.precio_total) AS ventas,
            SUM(v.cantidad * v.costo_unitario) AS costo_directo,
            COUNT(*) FILTER (WHERE v.costo_unitario IS NULL) AS ventas_sin_costo
     FROM ventas v
     LEFT JOIN productos p
       ON p.id = v.producto_id AND p.organizacion_id = v.organizacion_id
     WHERE v.organizacion_id = $1 AND v.fecha BETWEEN $2::date AND $3::date
     GROUP BY p.id, p.nombre
     ORDER BY SUM(v.precio_total) DESC`,
    [organizacionId, desde, hasta]
  );

  return {
    periodo: { desde, hasta },
    productos: rows.map((row) => {
      const ventas = Number(row.ventas);
      const costo = row.costo_directo === null ? null : Number(row.costo_directo);
      const faltanCostos = Number(row.ventas_sin_costo) > 0;
      return {
        ...row,
        ventas,
        costo_directo_conocido: costo,
        margen_bruto: costo === null || faltanCostos ? null : Number((ventas - costo).toFixed(2)),
        margen_porcentual: costo === null || faltanCostos || ventas === 0
          ? null
          : Number((((ventas - costo) / ventas) * 100).toFixed(2)),
      };
    }),
    aviso: 'El margen es bruto y se calcula con el costo guardado en cada venta; no incluye gastos indirectos ni impuestos.',
  };
}

module.exports = { ejecutar };

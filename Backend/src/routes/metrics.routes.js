const express = require('express');
const db = require('../config/db');
const verifyJWT = require('../middlewares/verifyJWT');
const rbac = require('../middlewares/rbac');

const router = express.Router();
const readRoles = ['admin', 'analista', 'vendedor', 'pyme', 'auditor'];

router.get('/summary', verifyJWT, rbac(...readRoles), async (req, res) => {
  const [summaryResult, topProductResult] = await Promise.all([
    db.query(
    `WITH base_mes AS (
       SELECT COALESCE(
         date_trunc('month', (SELECT MAX(fecha) FROM ventas WHERE organizacion_id = $1)),
         date_trunc('month', CURRENT_DATE)
       )::date AS actual
     ),
     periodos AS (
       SELECT actual,
              (actual - interval '1 month')::date AS anterior,
              (actual + interval '1 month')::date AS fin_actual,
              actual AS fin_anterior
       FROM base_mes
     )
     SELECT
         COALESCE(SUM(v.precio_total) FILTER (WHERE v.fecha >= p.actual AND v.fecha < p.fin_actual), 0) AS ventas_actuales,
         COALESCE(SUM(v.precio_total) FILTER (WHERE v.fecha >= p.anterior AND v.fecha < p.fin_anterior), 0) AS ventas_anteriores,
         COUNT(v.id) FILTER (WHERE v.fecha >= p.actual AND v.fecha < p.fin_actual) AS cantidad_actual,
         COUNT(v.id) FILTER (WHERE v.fecha >= p.anterior AND v.fecha < p.fin_anterior) AS cantidad_anterior,
         SUM(v.cantidad * v.costo_unitario) FILTER (WHERE v.fecha >= p.actual AND v.fecha < p.fin_actual) AS costo_actual,
         SUM(v.cantidad * v.costo_unitario) FILTER (WHERE v.fecha >= p.anterior AND v.fecha < p.fin_anterior) AS costo_anterior,
         COUNT(v.id) FILTER (WHERE v.fecha >= p.actual AND v.fecha < p.fin_actual AND v.costo_unitario IS NULL) AS costos_faltantes_actual,
         COUNT(v.id) FILTER (WHERE v.fecha >= p.anterior AND v.fecha < p.fin_anterior AND v.costo_unitario IS NULL) AS costos_faltantes_anterior
     FROM periodos p
     LEFT JOIN ventas v
         ON v.organizacion_id = $1 AND v.fecha >= p.anterior AND v.fecha < p.fin_actual`,
      [req.usuario.organizacion_id]
    ),
    db.query(
      `WITH base_mes AS (
         SELECT COALESCE(
           date_trunc('month', (SELECT MAX(fecha) FROM ventas WHERE organizacion_id = $1)),
           date_trunc('month', CURRENT_DATE)
         )::date AS actual
       )
       SELECT p.nombre, SUM(v.precio_total) AS ventas
       FROM base_mes b
       JOIN ventas v
         ON v.organizacion_id = $1
        AND v.fecha >= b.actual
        AND v.fecha < (b.actual + interval '1 month')::date
       LEFT JOIN productos p ON p.id = v.producto_id AND p.organizacion_id = v.organizacion_id
       GROUP BY p.nombre
       ORDER BY SUM(v.precio_total) DESC
       LIMIT 1`,
      [req.usuario.organizacion_id]
    ),
  ]);
  const row = summaryResult.rows[0];
  const ventasActuales = Number(row.ventas_actuales);
  const ventasAnteriores = Number(row.ventas_anteriores);
  const costoActual = row.costo_actual === null ? null : Number(row.costo_actual);
  const costoAnterior = row.costo_anterior === null ? null : Number(row.costo_anterior);
  const cantidadActual = Number(row.cantidad_actual);
  const cantidadAnterior = Number(row.cantidad_anterior);
  const ticketActual = cantidadActual ? ventasActuales / cantidadActual : 0;
  const ticketAnterior = cantidadAnterior ? ventasAnteriores / cantidadAnterior : 0;
  const margenActual = costoActual === null || Number(row.costos_faltantes_actual) > 0 || ventasActuales === 0
    ? null
    : ((ventasActuales - costoActual) / ventasActuales) * 100;
  const margenAnterior = costoAnterior === null || Number(row.costos_faltantes_anterior) > 0 || ventasAnteriores === 0
    ? null
    : ((ventasAnteriores - costoAnterior) / ventasAnteriores) * 100;
  const top = topProductResult.rows[0];
  return res.json({
    totalSales: ventasActuales,
    totalOrders: cantidadActual,
    avgTicket: ticketActual,
    topProduct: {
      name: top?.nombre || null,
      share: top && ventasActuales ? (Number(top.ventas) / ventasActuales) * 100 : 0,
    },
    grossMargin: margenActual === null ? null : Number(margenActual.toFixed(2)),
    deltas: {
      totalSales: ventasAnteriores ? Number((((ventasActuales - ventasAnteriores) / ventasAnteriores) * 100).toFixed(2)) : null,
      avgTicket: ticketAnterior > 0
        ? Number((((ticketActual - ticketAnterior) / ticketAnterior) * 100).toFixed(2))
        : null,
      topProduct: null,
      grossMargin: margenActual === null || margenAnterior === null
        ? null
        : Number((margenActual - margenAnterior).toFixed(2)),
    },
    costCoverage: {
      missingCurrent: Number(row.costos_faltantes_actual),
      missingPrevious: Number(row.costos_faltantes_anterior),
    },
  });
});

router.get('/trend', verifyJWT, rbac(...readRoles), async (req, res) => {
  const { rows } = await db.query(
    `WITH meses AS (
       SELECT generate_series(
         date_trunc('month', CURRENT_DATE) - interval '5 months',
         date_trunc('month', CURRENT_DATE),
         interval '1 month'
       ) AS inicio
     )
     SELECT CASE EXTRACT(MONTH FROM meses.inicio)
              WHEN 1 THEN 'Ene' WHEN 2 THEN 'Feb' WHEN 3 THEN 'Mar'
              WHEN 4 THEN 'Abr' WHEN 5 THEN 'May' WHEN 6 THEN 'Jun'
              WHEN 7 THEN 'Jul' WHEN 8 THEN 'Ago' WHEN 9 THEN 'Set'
              WHEN 10 THEN 'Oct' WHEN 11 THEN 'Nov' ELSE 'Dic'
            END AS month,
            COALESCE(SUM(v.precio_total), 0) AS ventas,
            CASE
              WHEN COUNT(v.id) = 0 OR COUNT(v.id) FILTER (WHERE v.costo_unitario IS NULL) > 0
                OR SUM(v.precio_total) = 0 THEN NULL
              ELSE ROUND(((SUM(v.precio_total) - SUM(v.cantidad * v.costo_unitario))
                / SUM(v.precio_total) * 100)::numeric, 2)
            END AS margen
     FROM meses
     LEFT JOIN ventas v
       ON v.organizacion_id = $1
      AND v.fecha >= meses.inicio
      AND v.fecha < LEAST(meses.inicio + interval '1 month', CURRENT_DATE + interval '1 day')
     GROUP BY meses.inicio
     ORDER BY meses.inicio`,
    [req.usuario.organizacion_id]
  );
  return res.json(rows.map((row) => ({
    month: row.month,
    ventas: Number(row.ventas),
    margen: row.margen === null ? null : Number(row.margen),
  })));
});

router.get('/channel-share', verifyJWT, rbac(...readRoles), async (req, res) => {
  const { rows } = await db.query(
    `SELECT COALESCE(c.nombre, 'Sin canal') AS name,
            SUM(v.precio_total) AS ventas
     FROM ventas v
     LEFT JOIN canales c ON c.id_canal = v.canal_id
     WHERE v.organizacion_id = $1
       AND v.fecha >= date_trunc('month', CURRENT_DATE)
       AND v.fecha < CURRENT_DATE + interval '1 day'
     GROUP BY c.nombre
     ORDER BY SUM(v.precio_total) DESC`,
    [req.usuario.organizacion_id]
  );
  const total = rows.reduce((sum, row) => sum + Number(row.ventas), 0);
  return res.json(rows.map((row) => ({
    name: row.name,
    value: total ? Number(((Number(row.ventas) / total) * 100).toFixed(2)) : 0,
  })));
});

module.exports = router;

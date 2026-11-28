const db = require('../config/db');

async function ventasPorPeriodo(organizacionId, desde, hasta) {
  const { rows } = await db.query(
    `SELECT fecha, SUM(precio_total) AS total, COUNT(*) AS cantidad_ventas
     FROM ventas
     WHERE organizacion_id = $1 AND fecha BETWEEN $2 AND $3
     GROUP BY fecha
     ORDER BY fecha`,
    [organizacionId, desde, hasta]
  );
  return rows;
}

async function productosMasVendidos(organizacionId, limite = 10) {
  const { rows } = await db.query(
    `SELECT p.nombre, SUM(v.cantidad) AS unidades_vendidas, SUM(v.precio_total) AS ingreso_total
     FROM ventas v
     JOIN productos p ON p.id = v.producto_id
     WHERE v.organizacion_id = $1
     GROUP BY p.nombre
     ORDER BY unidades_vendidas DESC
     LIMIT $2`,
    [organizacionId, limite]
  );
  return rows;
}

async function margenPorProducto(organizacionId) {
  const { rows } = await db.query(
    `SELECT p.nombre,
            p.precio_unitario,
            p.costo_unitario,
            (p.precio_unitario - p.costo_unitario) AS margen_unitario,
            CASE WHEN p.precio_unitario > 0
                 THEN ROUND(((p.precio_unitario - p.costo_unitario) / p.precio_unitario) * 100, 2)
                 ELSE 0 END AS margen_porcentual
     FROM productos p
     WHERE p.organizacion_id = $1`,
    [organizacionId]
  );
  return rows;
}

async function ventasPorVendedor(organizacionId, desde, hasta) {
  const { rows } = await db.query(
    `SELECT u.email AS vendedor, SUM(v.precio_total) AS total_vendido, COUNT(*) AS numero_ventas
     FROM ventas v
     JOIN usuarios u ON u.id = v.usuario_id
     WHERE v.organizacion_id = $1 AND v.fecha BETWEEN $2 AND $3
     GROUP BY u.email
     ORDER BY total_vendido DESC`,
    [organizacionId, desde, hasta]
  );
  return rows;
}

async function tendenciaMensual(organizacionId, anio) {
  const { rows } = await db.query(
    `SELECT EXTRACT(MONTH FROM fecha) AS mes, SUM(precio_total) AS total
     FROM ventas
     WHERE organizacion_id = $1 AND EXTRACT(YEAR FROM fecha) = $2
     GROUP BY mes
     ORDER BY mes`,
    [organizacionId, anio]
  );
  return rows;
}

module.exports = {
  ventasPorPeriodo,
  productosMasVendidos,
  margenPorProducto,
  ventasPorVendedor,
  tendenciaMensual,
};
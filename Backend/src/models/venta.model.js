const db = require('../config/db');

const ventaModel = {
  async listarPorOrganizacion(organizacionId, filtros = {}) {
    const { desde, hasta, productoId } = filtros;
    let sql = `SELECT v.*, p.nombre AS producto_nombre
               FROM ventas v
               LEFT JOIN productos p
                 ON p.id = v.producto_id AND p.organizacion_id = v.organizacion_id
               WHERE v.organizacion_id = $1`;
    const params = [organizacionId];

    if (desde) {
      sql += ` AND v.fecha >= $${params.length + 1}`;
      params.push(desde);
    }
    if (hasta) {
      sql += ` AND v.fecha <= $${params.length + 1}`;
      params.push(hasta);
    }
    if (productoId) {
      sql += ` AND v.producto_id = $${params.length + 1}`;
      params.push(productoId);
    }
    sql += ' ORDER BY v.fecha DESC';
    const { rows } = await db.query(sql, params);
    return rows;
  },

  async crear({ organizacionId, productoId, usuarioId, fecha, cantidad, precioTotal, origen }) {
    const { rows } = await db.query(
      `INSERT INTO ventas (
         organizacion_id, producto_id, usuario_id, fecha, cantidad,
         precio_unitario, costo_unitario, precio_total, origen
       )
       SELECT $1, p.id, $3, $4, $5, round($6::numeric / $5, 2),
              p.costo_unitario, $6, $7
       FROM productos p
       WHERE p.id = $2 AND p.organizacion_id = $1
       RETURNING *`,
      [organizacionId, productoId, usuarioId, fecha, cantidad, precioTotal, origen]
    );
    return rows[0];
  },
};

module.exports = ventaModel;
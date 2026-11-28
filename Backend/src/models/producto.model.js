const db = require('../config/db');

const productoModel = {
  async listarPorOrganizacion(organizacionId) {
    const { rows } = await db.query(
      'SELECT * FROM productos WHERE organizacion_id = $1 ORDER BY nombre',
      [organizacionId]
    );
    return rows;
  },

  async obtenerPorId(organizacionId, id) {
    const { rows } = await db.query(
      'SELECT * FROM productos WHERE organizacion_id = $1 AND id = $2',
      [organizacionId, id]
    );
    return rows[0];
  },
};

module.exports = productoModel;
const { TONO_SERENO } = require('../config/constants');

const rbac = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({ mensaje: 'No autenticado.' });
  }
  if (!rolesPermitidos.includes(req.usuario.rol)) {
    return res.status(403).json({
      mensaje: TONO_SERENO.ERROR_GENERICO,
      detalle: 'No tiene permisos para realizar esta acción.',
    });
  }
  next();
};

module.exports = rbac;
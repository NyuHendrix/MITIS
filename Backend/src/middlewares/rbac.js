const { TONO_SERENO } = require('../config/constants');

const ROLE_ALIASES = Object.freeze({
  admin_maestro: ['admin'],
  pyme: ['vendedor'],
  vendedor: ['pyme'],
  colaborador: ['analista'],
  analista: ['colaborador'],
});

const rbac = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({ mensaje: 'No autenticado.' });
  }
  const effectiveRoles = [req.usuario.rol, ...(ROLE_ALIASES[req.usuario.rol] || [])];
  if (!rolesPermitidos.some((role) => effectiveRoles.includes(role))) {
    return res.status(403).json({
      mensaje: TONO_SERENO.ERROR_GENERICO,
      detalle: 'No tiene permisos para realizar esta acción.',
    });
  }
  next();
};

module.exports = rbac;
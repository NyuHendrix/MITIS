const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { ROLES } = require('../config/constants');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedRoles = Object.values(ROLES);

const verifyJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ mensaje: 'No se proporcionó un token de acceso válido.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (
      !payload
      || typeof payload !== 'object'
      || !UUID_PATTERN.test(payload.id)
      || !UUID_PATTERN.test(payload.organizacion_id)
      || !allowedRoles.includes(payload.rol)
    ) {
      return res.status(401).json({ mensaje: 'El token es inválido o ha expirado.' });
    }
    req.usuario = {
      id: payload.id,
      organizacion_id: payload.organizacion_id,
      rol: payload.rol,
    };
    next();
  } catch (err) {
    return res.status(401).json({ mensaje: 'El token es inválido o ha expirado.' });
  }
};

module.exports = verifyJWT;
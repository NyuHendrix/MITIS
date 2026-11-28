const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { TONO_SERENO } = require('../config/constants');

const verifyJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ mensaje: 'No se proporcionó un token de acceso válido.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.usuario = payload; // { id, organizacion_id, rol }
    next();
  } catch (err) {
    return res.status(401).json({ mensaje: 'El token es inválido o ha expirado.' });
  }
};

module.exports = verifyJWT;
const jwt = require('jsonwebtoken');
const { verifyAccessToken } = require('../utils/jwt');

function auth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ mensaje: 'Se requiere un access token Bearer.' });
  }

  try {
    const payload = verifyAccessToken(match[1].trim());
    req.user = payload;
    req.usuario = {
      id: payload.id,
      organizacion_id: payload.organizacion_id,
      rol: payload.rol,
    };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error.name === 'TokenExpiredError') {
      return res.status(401).json({ mensaje: 'El access token es inválido o ha expirado.' });
    }
    if (error.name === 'InvalidTokenClaimsError') {
      return res.status(403).json({ mensaje: 'El access token no contiene claims válidos.' });
    }
    return next(error);
  }
}

function authIfBearerPresent(req, res, next) {
  if (!req.headers.authorization) {
    if (req.usuario) req.user = { ...req.usuario };
    return next();
  }

  return auth(req, res, (error) => {
    if (error) return next(error);
    if (
      req.usuario
      && (
        req.user.id !== req.usuario.id
        || req.user.organizacion_id !== req.usuario.organizacion_id
      )
    ) {
      return res.status(403).json({ mensaje: 'El token no corresponde a la sesión actual.' });
    }
    return next();
  });
}

module.exports = auth;
module.exports.authIfBearerPresent = authIfBearerPresent;

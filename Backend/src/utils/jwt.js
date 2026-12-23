const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function signAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      organizacion_id: user.organizacion_id,
      rol: user.rol,
      token_type: 'access',
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' },
  );
}

function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  if (
    !payload
    || typeof payload !== 'object'
    || (payload.token_type && payload.token_type !== 'access')
    || !UUID_PATTERN.test(payload.id || '')
    || !UUID_PATTERN.test(payload.organizacion_id || '')
    || typeof payload.rol !== 'string'
    || !payload.rol
  ) {
    const error = new Error('Access token con claims inválidos.');
    error.name = 'InvalidTokenClaimsError';
    throw error;
  }
  return payload;
}

function signRefreshToken(userId, familyId) {
  const token = jwt.sign(
    { sub: userId, family_id: familyId, token_type: 'refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn, algorithm: 'HS256' },
  );
  const { exp } = jwt.decode(token);
  return { token, expiresAt: new Date(exp * 1000) };
}

function verifyRefreshToken(token, options = {}) {
  const payload = jwt.verify(token, env.jwtRefreshSecret, {
    algorithms: ['HS256'],
    ignoreExpiration: options.ignoreExpiration === true,
  });
  if (
    !payload
    || typeof payload !== 'object'
    || payload.token_type !== 'refresh'
    || typeof payload.sub !== 'string'
    || typeof payload.family_id !== 'string'
    || !Number.isInteger(payload.exp)
  ) {
    const error = new Error('Refresh token inválido.');
    error.name = 'InvalidTokenClaimsError';
    throw error;
  }
  return payload;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
};

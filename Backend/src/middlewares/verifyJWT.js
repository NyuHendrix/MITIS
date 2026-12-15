const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const env = require('../config/env');
const { ROLES } = require('../config/constants');
const { runWithContext } = require('../services/ia/requestContext');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedRoles = Object.values(ROLES);
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;
const TRIAL_EXEMPT_PATHS = [
  /\/auth\/(?:me|logout)$/,
  /\/payments\/(?:stripe|paypal)\//,
  /\/consentimientos(?:\/|$)/,
  /\/account(?:\/|$)/,
];

function hashIp(ip) {
  return crypto.createHash('sha256').update(ip || 'unknown').digest('hex');
}

function hashUa(ua) {
  return crypto.createHash('sha256').update(ua || 'unknown').digest('hex');
}

async function resolveSession(req) {
  // 1. Preferir sesión opaca en cookie HttpOnly
  const cookieName = env.nodeEnv === 'production' ? '__Host-mitis-session' : 'mitis-session';
  const opaqueId = req.cookies ? req.cookies[cookieName] : null;
  if (opaqueId && typeof opaqueId === 'string' && opaqueId.length >= 32) {
    const { rows } = await db.query(
      `SELECT s.usuario_id, u.organizacion_id, r.codigo AS rol, s.expira_en, s.activa
       FROM sesiones_activas s
       JOIN usuarios u
         ON u.id = s.usuario_id
        AND u.organizacion_id = s.organizacion_id
        AND u.activo = true
       JOIN roles r ON r.id_rol = u.id_rol
       WHERE s.id = $1 AND s.activa = true`,
      [opaqueId]
    );
    const sess = rows[0];
    if (sess && new Date(sess.expira_en) > new Date()) {
      // Reconciliar el rol guardado con la asignación vigente del usuario.
      db.query(
        `UPDATE sesiones_activas
         SET ultima_uso = now(), ip_hash = $2, ua_hash = $3, rol = $4
         WHERE id = $1`,
        [opaqueId, hashIp(req.ip), hashUa(req.headers['user-agent']), sess.rol]
      ).catch(() => {});
      return {
        id: sess.usuario_id,
        organizacion_id: sess.organizacion_id,
        rol: sess.rol,
        sessionId: opaqueId,
      };
    }
  }

  // 2. Fallback a JWT en Authorization header (modo transición)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
      if (
        payload
        && typeof payload === 'object'
        && UUID_PATTERN.test(payload.id)
        && UUID_PATTERN.test(payload.organizacion_id)
        && allowedRoles.includes(payload.rol)
      ) {
        return {
          id: payload.id,
          organizacion_id: payload.organizacion_id,
          rol: payload.rol,
          sessionId: null,
        };
      }
    } catch {
      // token inválido, continuar para rechazar
    }
  }

  return null;
}

function isTrialExempt(req) {
  const pathname = String(req.originalUrl || req.path || '').split('?')[0];
  return TRIAL_EXEMPT_PATHS.some((pattern) => pattern.test(pathname));
}

const verifyJWT = async (req, res, next) => {
  try {
    const session = await resolveSession(req);
    if (!session) {
      return res.status(401).json({ mensaje: 'El token es inválido o ha expirado.' });
    }
    req.usuario = {
      id: session.id,
      organizacion_id: session.organizacion_id,
      rol: session.rol,
    };
    req.sessionId = session.sessionId;

    if (session.rol !== 'admin_maestro' && !isTrialExempt(req)) {
      const { rows } = await db.query(
        `SELECT estado_suscripcion, prueba_hasta
         FROM organizaciones
         WHERE id = $1`,
        [session.organizacion_id]
      );
      const subscription = rows[0];
      const trialValid = subscription?.estado_suscripcion === 'trial'
        && subscription.prueba_hasta
        && new Date(subscription.prueba_hasta) > new Date();
      if (!subscription) {
        return res.status(403).json({
          code: 'SUBSCRIPTION_STATUS_UNAVAILABLE',
          mensaje: 'No pudimos verificar el estado de la cuenta.',
        });
      }
      if (subscription.estado_suscripcion !== 'active' && !trialValid) {
        if (subscription.estado_suscripcion === 'trial') {
          await db.query(
            `UPDATE organizaciones
             SET estado_suscripcion = 'expired'
             WHERE id = $1 AND estado_suscripcion = 'trial' AND prueba_hasta <= now()`,
            [session.organizacion_id]
          );
        }
        return res.status(402).json({
          code: 'TRIAL_EXPIRED',
          pruebaHasta: subscription.prueba_hasta,
          mensaje: 'El periodo de prueba de 7 días terminó. Revisa los planes para continuar.',
        });
      }
    }

    return runWithContext({
      organizacionId: req.usuario.organizacion_id,
      usuarioId: req.usuario.id,
      rol: req.usuario.rol,
    }, next);
  } catch (error) {
    return next(error);
  }
};

module.exports = verifyJWT;
module.exports.resolveSession = resolveSession;
module.exports.SESSION_MAX_AGE_MS = SESSION_MAX_AGE_MS;
module.exports.isTrialExempt = isTrialExempt;
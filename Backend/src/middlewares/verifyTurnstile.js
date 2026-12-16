const env = require('../config/env');

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 5000;
const MAX_TOKEN_LENGTH = 4096;

/**
 * Verifica el token de Cloudflare Turnstile en el registro.
 * - Si TURNSTILE_SECRET_KEY no está configurado en desarrollo/test, permite continuar.
 * - En producción, la ausencia de TURNSTILE_SECRET_KEY falla cerrada (503).
 * - Un token ausente, inválido o expirado bloquea la creación de cuentas.
 * Debe ejecutarse antes de `validate(...)` para leer el token antes de que Joi lo recorte.
 */
async function verifyTurnstile(req, res, next) {
  if (!env.turnstileSecretKey) {
    if (env.nodeEnv === 'production') {
      return res.status(503).json({ mensaje: 'Verificación anti-bot no configurada.' });
    }
    return next();
  }

  const rawToken = req.body?.turnstileToken;
  const token = typeof rawToken === 'string' ? rawToken.trim() : '';
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return res.status(400).json({ mensaje: 'Completa la verificación de seguridad (Turnstile).' });
  }

  try {
    const body = new URLSearchParams({
      secret: env.turnstileSecretKey,
      response: token,
      ...(req.ip ? { remoteip: req.ip } : {}),
    });

    const timeoutSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(TURNSTILE_TIMEOUT_MS)
      : undefined;

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: timeoutSignal,
    });

    const result = await response.json();
    if (!result || result.success !== true) {
      return res.status(403).json({ mensaje: 'Verificación de seguridad inválida o expirada.' });
    }

    return next();
  } catch (err) {
    console.error('[turnstile] No se pudo verificar el token:', err?.message || err);
    return res.status(503).json({
      mensaje: 'No pudimos verificar la seguridad de la solicitud. Inténtalo de nuevo en unos minutos.',
    });
  }
}

module.exports = verifyTurnstile;

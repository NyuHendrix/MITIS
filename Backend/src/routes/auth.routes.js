const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const db = require('../config/db');
const env = require('../config/env');
const validate = require('../middlewares/validate');
const verifyJWT = require('../middlewares/verifyJWT');
const { comparePassword, DUMMY_PASSWORD_HASH, hashPassword } = require('../utils/passwordHash');
const passwordResetEmail = require('../services/auth/passwordResetEmail.service');

const router = express.Router();

function hashIp(ip) {
  return crypto.createHash('sha256').update(ip || 'unknown').digest('hex');
}

function hashUa(ua) {
  return crypto.createHash('sha256').update(ua || 'unknown').digest('hex');
}

async function crearSesion(usuario, req) {
  const { rows } = await db.query(
    `INSERT INTO sesiones_activas (usuario_id, organizacion_id, rol, expira_en, ip_hash, ua_hash)
     VALUES ($1, $2, $3, now() + interval '8 hours', $4, $5)
     RETURNING id`,
    [usuario.id, usuario.organizacion_id, usuario.rol, hashIp(req.ip), hashUa(req.headers['user-agent'])]
  );
  return rows[0].id;
}

async function invalidarSesion(sessionId) {
  if (!sessionId) return;
  await db.query(
    'UPDATE sesiones_activas SET activa = false WHERE id = $1',
    [sessionId]
  );
}

function setSessionCookie(res, sessionId) {
  const cookieOptions = {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/',
  };
  // Solo usar prefijo __Host- en HTTPS con Path=/ y sin Domain
  const cookieName = env.nodeEnv === 'production' ? '__Host-mitis-session' : 'mitis-session';
  res.cookie(cookieName, sessionId, cookieOptions);
}

function clearSessionCookie(res) {
  const cookieName = env.nodeEnv === 'production' ? '__Host-mitis-session' : 'mitis-session';
  res.clearCookie(cookieName, {
    path: '/',
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  });
}

const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
  password: Joi.string().min(1).max(128).required(),
});

const registerSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
  password: Joi.string().min(8).max(128).required(),
  organization: Joi.string().trim().min(2).max(150).required(),
  taxId: Joi.string().trim().max(40).allow('', null).optional(),
  termsAccepted: Joi.boolean().valid(true).required(),
  privacyAccepted: Joi.boolean().valid(true).required(),
  aiRecommendations: Joi.boolean().default(false),
  monthlyReport: Joi.boolean().default(false),
});

const googleExchangeSchema = Joi.object({
  accessToken: Joi.string().min(20).max(8192).required(),
});

const googleRegisterSchema = Joi.object({
  accessToken: Joi.string().min(20).max(8192).required(),
  organization: Joi.string().trim().min(2).max(150).required(),
  taxId: Joi.string().trim().max(40).allow('', null).optional(),
  termsAccepted: Joi.boolean().valid(true).required(),
  privacyAccepted: Joi.boolean().valid(true).required(),
  aiRecommendations: Joi.boolean().default(false),
  monthlyReport: Joi.boolean().default(false),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().hex().length(64).required(),
  password: Joi.string().min(8).max(128).custom((value, helpers) => {
    if (!/[0-9!@#$]/.test(value) || /(123|abc|qwerty)/i.test(value)) {
      return helpers.error('any.invalid');
    }
    return value;
  }).messages({ 'any.invalid': 'La contraseña no cumple las reglas de seguridad.' }).required(),
});

function authError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

async function getGoogleIdentity(accessToken) {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw authError(503, 'GOOGLE_AUTH_NOT_CONFIGURED', 'El acceso con Google no está configurado en el servidor.');
  }

  let response;
  try {
    response = await fetch(`${env.supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        apikey: env.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw authError(502, 'SUPABASE_AUTH_UNAVAILABLE', 'No pudimos verificar la cuenta con Supabase. Inténtalo de nuevo.');
  }

  if (!response.ok) {
    throw authError(401, 'GOOGLE_AUTH_INVALID', 'La sesión de Google expiró o no es válida. Vuelve a intentarlo.');
  }

  const identity = await response.json();
  const providers = identity.app_metadata?.providers;
  const isGoogleIdentity = identity.app_metadata?.provider === 'google'
    || (Array.isArray(providers) && providers.includes('google'));

  if (!identity.id || !identity.email || !identity.email_confirmed_at || !isGoogleIdentity) {
    throw authError(401, 'GOOGLE_IDENTITY_UNVERIFIED', 'Google debe verificar el correo antes de crear o vincular la cuenta.');
  }

  return {
    id: identity.id,
    email: identity.email.trim().toLowerCase(),
  };
}

async function createAccount({ email, passwordHash, organization, taxId, aiRecommendations, monthlyReport, authUserId = null }) {
  const client = await db.getClient();

  try {
    await client.query('BEGIN');
    const roleResult = await client.query(
      'SELECT id_rol FROM roles WHERE codigo = $1',
      ['pyme']
    );
    if (!roleResult.rows[0]) {
      throw new Error('No se encontró el rol PYME requerido para el registro.');
    }

    const organizationResult = await client.query(
      `INSERT INTO organizaciones (
         nombre, identificacion_legal, estado_suscripcion, prueba_hasta
       )
       VALUES ($1, NULLIF($2, ''), 'trial', now() + interval '7 days')
       RETURNING id, estado_suscripcion, prueba_hasta`,
      [organization, taxId || null]
    );
    const organizationId = organizationResult.rows[0].id;

    const userResult = await client.query(
      `INSERT INTO usuarios (organizacion_id, id_rol, auth_user_id, email, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, organizacion_id, email`,
      [organizationId, roleResult.rows[0].id_rol, authUserId, email, passwordHash]
    );
    const user = {
      ...userResult.rows[0],
      rol: 'pyme',
      estado_suscripcion: organizationResult.rows[0].estado_suscripcion,
      prueba_hasta: organizationResult.rows[0].prueba_hasta,
    };
    const consentRecords = [
      ['terms', 'Aceptación de términos y condiciones', true],
      ['privacy', 'Aceptación de política de privacidad', true],
      ['ai_recommendations', 'Recomendaciones de Breidy IA', aiRecommendations],
      ['monthly_report', 'Informe mensual por correo', monthlyReport],
    ];

    for (const [type, purpose, granted] of consentRecords) {
      await client.query(
        `INSERT INTO consentimientos
          (organizacion_id, usuario_id, tipo, finalidad, version_terminos, otorgado)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [organizationId, user.id, type, purpose, '1.0', granted]
      );
    }

    await client.query('COMMIT');
    return user;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function registrationConflict(error) {
  if (error.code === '23505' && error.constraint === 'usuarios_email_lower_uidx') {
    return 'Ya existe una cuenta con ese correo electrónico.';
  }
  if (error.code === '23505' && error.constraint === 'organizaciones_identificacion_legal_key') {
    return 'Ya existe una organización con esa identificación legal.';
  }
  if (error.code === '23505' && error.constraint === 'usuarios_auth_user_id_uidx') {
    return 'Esta cuenta de Google ya está vinculada a otro usuario.';
  }
  return null;
}

async function issueSession(user, req, res) {
  const sessionId = await crearSesion(user, req);
  setSessionCookie(res, sessionId);
  const accessToken = jwt.sign(
    { id: user.id, organizacion_id: user.organizacion_id, rol: user.rol },
    env.jwtSecret,
    { expiresIn: '15m', algorithm: 'HS256' }
  );
  const authenticatedUser = publicUser(user);
  return { token: accessToken, user: authenticatedUser, usuario: authenticatedUser };
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    rol: user.rol,
    role: user.rol,
    organizacion_id: user.organizacion_id,
    subscriptionStatus: user.estado_suscripcion,
    trialEndsAt: user.prueba_hasta,
  };
}

router.post('/register', validate(registerSchema), async (req, res) => {
  const { email, password, organization, taxId, aiRecommendations, monthlyReport } = req.body;
  try {
    const user = await createAccount({
      email,
      passwordHash: await hashPassword(password),
      organization,
      taxId,
      aiRecommendations,
      monthlyReport,
    });
    return res.status(201).json({ ok: true, ...await issueSession(user, req, res) });
  } catch (error) {
    const conflict = registrationConflict(error);
    if (conflict) return res.status(409).json({ mensaje: conflict });
    throw error;
  }
});

router.post('/oauth/google', validate(googleExchangeSchema), async (req, res, next) => {
  try {
    const identity = await getGoogleIdentity(req.body.accessToken);
    const { rows } = await db.query(
      `SELECT u.id, u.organizacion_id, u.email, u.auth_user_id, r.codigo AS rol,
              o.estado_suscripcion, o.prueba_hasta
       FROM usuarios u
       JOIN roles r ON r.id_rol = u.id_rol
       JOIN organizaciones o ON o.id = u.organizacion_id
       WHERE u.auth_user_id = $1 OR LOWER(u.email) = $2
       LIMIT 2`,
      [identity.id, identity.email]
    );

    if (rows.length === 0) {
      return res.status(409).json({
        code: 'REGISTRATION_REQUIRED',
        mensaje: 'Completa los datos de tu comercio para crear la cuenta.',
      });
    }
    if (rows.length !== 1) {
      return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: 'No se pudo vincular esta cuenta de Google.' });
    }

    let user = rows[0];
    if (user.email.toLowerCase() !== identity.email) {
      return res.status(409).json({ code: 'GOOGLE_EMAIL_MISMATCH', mensaje: 'El correo de Google no coincide con el correo de esta cuenta.' });
    }
    if (user.auth_user_id && user.auth_user_id !== identity.id) {
      return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: 'Esta cuenta local ya está vinculada a otra identidad.' });
    }
    if (!user.auth_user_id) {
      const linked = await db.query(
        `UPDATE usuarios
         SET auth_user_id = $1, actualizado_en = now()
         WHERE id = $2 AND (auth_user_id IS NULL OR auth_user_id = $1)
         RETURNING id, organizacion_id, email`,
        [identity.id, user.id]
      );
      if (!linked.rows[0]) {
        return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: 'Esta cuenta local ya está vinculada a otra identidad.' });
      }
      user = { ...user, ...linked.rows[0] };
    }

    return res.json(await issueSession(user, req, res));
  } catch (error) {
    if (Number.isInteger(error.status)) {
      return res.status(error.status).json({ code: error.code, mensaje: error.message });
    }
    const conflict = registrationConflict(error);
    if (conflict) return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: conflict });
    return next(error);
  }
});

router.post('/oauth/google/register', validate(googleRegisterSchema), async (req, res, next) => {
  try {
    const identity = await getGoogleIdentity(req.body.accessToken);
    const user = await createAccount({
      email: identity.email,
      passwordHash: await hashPassword(crypto.randomBytes(32).toString('hex')),
      organization: req.body.organization,
      taxId: req.body.taxId,
      aiRecommendations: req.body.aiRecommendations,
      monthlyReport: req.body.monthlyReport,
      authUserId: identity.id,
    });
    return res.status(201).json({ ok: true, ...await issueSession(user, req, res) });
  } catch (error) {
    const conflict = registrationConflict(error);
    if (conflict) return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: conflict });
    if (Number.isInteger(error.status)) {
      return res.status(error.status).json({ code: error.code, mensaje: error.message });
    }
    return next(error);
  }
});

router.post('/forgot-password', validate(forgotPasswordSchema), async (req, res) => {
  if (!passwordResetEmail.isConfigured()) {
    return res.status(503).json({
      mensaje: 'El servicio de correo de recuperación no está disponible en este momento.',
    });
  }

  const client = await db.getClient();
  let token;
  let email;

  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT id, email FROM public.usuarios WHERE LOWER(email) = $1 AND activo = true LIMIT 1',
      [req.body.email]
    );

    if (!rows[0]) {
      await client.query('COMMIT');
      return res.json({
        ok: true,
        mensaje: 'Si existe una cuenta asociada, recibirás un enlace para cambiar la contraseña.',
      });
    }

    token = crypto.randomBytes(32).toString('hex');
    email = rows[0].email;

    await client.query(
      `UPDATE public.password_reset_tokens
       SET usado_en = now()
       WHERE usuario_id = $1 AND usado_en IS NULL`,
      [rows[0].id]
    );
    await client.query(
      `INSERT INTO public.password_reset_tokens (usuario_id, token_hash, expira_en)
       VALUES ($1, $2, now() + interval '30 minutes')`,
      [rows[0].id, crypto.createHash('sha256').update(token).digest('hex')]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  const resetUrl = `${env.frontendUrl.replace(/\/+$/, '')}/nueva-contrasena?token=${encodeURIComponent(token)}`;
  try {
    await passwordResetEmail.sendPasswordResetEmail({ to: email, resetUrl });
  } catch (error) {
    console.error('No se pudo enviar un correo de recuperación de contraseña.', {
      code: error.code || 'PASSWORD_RESET_EMAIL_FAILED',
    });
  }

  return res.json({
    ok: true,
    mensaje: 'Si existe una cuenta asociada, recibirás un enlace para cambiar la contraseña.',
  });
});

router.post('/reset-password', validate(resetPasswordSchema), async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const client = await db.getClient();

  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT id, usuario_id
       FROM public.password_reset_tokens
       WHERE token_hash = $1 AND usado_en IS NULL AND expira_en > now()
       FOR UPDATE`,
      [tokenHash]
    );

    if (!rows[0]) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        mensaje: 'El enlace no es válido o ya venció. Solicita uno nuevo.',
      });
    }

    const passwordHash = await hashPassword(req.body.password);
    const updatedUser = await client.query(
      `UPDATE public.usuarios
       SET password_hash = $1, actualizado_en = now()
       WHERE id = $2 AND activo = true
       RETURNING id`,
      [passwordHash, rows[0].usuario_id]
    );

    if (!updatedUser.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        mensaje: 'El enlace no es válido o ya venció. Solicita uno nuevo.',
      });
    }

    await client.query(
      `UPDATE public.password_reset_tokens
       SET usado_en = now()
       WHERE usuario_id = $1 AND usado_en IS NULL`,
      [rows[0].usuario_id]
    );
    await client.query(
      'UPDATE public.sesiones_activas SET activa = false WHERE usuario_id = $1 AND activa = true',
      [rows[0].usuario_id]
    );
    await client.query('COMMIT');

    return res.json({ ok: true });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const email = req.body.email;
  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, u.password_hash, r.codigo AS rol,
            o.estado_suscripcion, o.prueba_hasta
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol
     JOIN organizaciones o ON o.id = u.organizacion_id
     WHERE LOWER(u.email) = $1 AND u.activo = true
     LIMIT 2`,
    [email]
  );
  const user = rows.length === 1 ? rows[0] : null;
  const passwordMatches = await comparePassword(
    req.body.password,
    user ? user.password_hash : DUMMY_PASSWORD_HASH
  );

  if (!user || !passwordMatches) {
    return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
  }

  // Crear sesión opaca y emitir cookie HttpOnly
  const sessionId = await crearSesion(user, req);
  setSessionCookie(res, sessionId);

  // Access token JWT de corta duración para fallback/transición (opcional, en body)
  const accessToken = jwt.sign(
    { id: user.id, organizacion_id: user.organizacion_id, rol: user.rol },
    env.jwtSecret,
    { expiresIn: '15m', algorithm: 'HS256' }
  );

  const authenticatedUser = publicUser(user);

  return res.json({
    token: accessToken,
    user: authenticatedUser,
    usuario: authenticatedUser,
  });
});

router.post('/logout', verifyJWT, async (req, res) => {
  // Invalidar sesión opaca si existe
  if (req.sessionId) {
    await invalidarSesion(req.sessionId);
  }
  clearSessionCookie(res);
  return res.json({ mensaje: 'Sesión cerrada correctamente.' });
});

router.get('/me', verifyJWT, async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, r.codigo AS rol,
            o.estado_suscripcion, o.prueba_hasta
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol
     JOIN organizaciones o ON o.id = u.organizacion_id
     WHERE u.id = $1 AND u.organizacion_id = $2 AND u.activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );

  if (!rows[0]) {
    return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
  }

  return res.json(publicUser(rows[0]));
});

module.exports = router;

const express = require('express');
const crypto = require('crypto');
const Joi = require('joi');
const db = require('../config/db');
const env = require('../config/env');
const validate = require('../middlewares/validate');
const verifyJWT = require('../middlewares/verifyJWT');
const verifyTurnstile = require('../middlewares/verifyTurnstile');
const { comparePassword, DUMMY_PASSWORD_HASH, hashPassword } = require('../utils/passwordHash');
const passwordResetEmail = require('../services/auth/passwordResetEmail.service');
const { signAccessToken, hashToken } = require('../utils/jwt');
const refreshTokens = require('../services/auth/refreshTokens.service');
const auth = require('../middlewares/auth');

const router = express.Router();

function hashIp(ip) {
  return crypto.createHash('sha256').update(ip || 'unknown').digest('hex');
}

function hashUa(ua) {
  return crypto.createHash('sha256').update(ua || 'unknown').digest('hex');
}

async function crearSesion(usuario, req) {
  // Quitar cualquier sesión activa previa de este usuario: un login nuevo deja
  // solo la sesión actual (evita sesiones activas duplicadas o huérfanas).
  await db.query(
    'UPDATE sesiones_activas SET activa = false WHERE usuario_id = $1 AND activa = true',
    [usuario.id]
  );
  await db.query(
    'DELETE FROM sesiones_activas WHERE usuario_id = $1 AND expira_en < now()',
    [usuario.id]
  );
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

function refreshCookieName() {
  return env.nodeEnv === 'production' ? '__Host-mitis-refresh' : 'mitis-refresh';
}

function setRefreshCookie(res, token, expiresAt) {
  res.cookie(refreshCookieName(), token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: Math.max(expiresAt.getTime() - Date.now(), 0),
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(refreshCookieName(), {
    path: '/',
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'strict',
  });
}

const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
  password: Joi.string().min(1).max(128).required(),
});

const registerSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
  password: Joi.string().min(8).max(128).required(),
  fullName: Joi.string().trim().max(150).allow('').default(''),
  organization: Joi.string().trim().min(2).max(150).required(),
  taxId: Joi.string().trim().max(40).allow('', null).optional(),
  plan: Joi.string().valid('esencial', 'profesional', 'empresa').default('esencial'),
  billingCycle: Joi.string().valid('mensual', 'anual').default('mensual'),
  termsAccepted: Joi.boolean().valid(true).required(),
  privacyAccepted: Joi.boolean().valid(true).required(),
  aiRecommendations: Joi.boolean().default(false),
  monthlyReport: Joi.boolean().default(false),
  turnstileToken: Joi.string().trim().max(4096).allow('', null).optional(),
});

const googleExchangeSchema = Joi.object({
  accessToken: Joi.string().min(20).max(8192).required(),
});

const googleRegisterSchema = Joi.object({
  accessToken: Joi.string().min(20).max(8192).required(),
  fullName: Joi.string().trim().max(150).allow('').default(''),
  organization: Joi.string().trim().min(2).max(150).required(),
  taxId: Joi.string().trim().max(40).allow('', null).optional(),
  plan: Joi.string().valid('esencial', 'profesional', 'empresa').default('esencial'),
  billingCycle: Joi.string().valid('mensual', 'anual').default('mensual'),
  termsAccepted: Joi.boolean().valid(true).required(),
  privacyAccepted: Joi.boolean().valid(true).required(),
  aiRecommendations: Joi.boolean().default(false),
  monthlyReport: Joi.boolean().default(false),
  turnstileToken: Joi.string().trim().max(4096).allow('', null).optional(),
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

  const profileSchema = Joi.object({
    fullName: Joi.string().trim().min(1).max(150),
    organization: Joi.string().trim().min(2).max(150),
    taxId: Joi.string().trim().max(40).allow('', null),
    locale: Joi.string().valid('es', 'en', 'fr', 'pt', 'zh', 'ar'),
  }).min(1).unknown(false);

  const emailChangeSchema = Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
    currentPassword: Joi.string().min(1).max(128),
  }).unknown(false);

  const profilePasswordSchema = Joi.object({
    currentPassword: Joi.string().min(1).max(128),
    password: Joi.string().min(8).max(128).custom((value, helpers) => {
      if (!/[0-9!@#$]/.test(value) || /(123|abc|qwerty)/i.test(value)) {
        return helpers.error('any.invalid');
      }
      return value;
    }).messages({ 'any.invalid': 'La contraseña no cumple las reglas de seguridad.' }).required(),
  }).unknown(false);

  const confirmEmailSchema = Joi.object({
    token: Joi.string().hex().length(64).required(),
  }).unknown(false);

  const avatarUploadSchema = Joi.object({
    contentType: Joi.string().valid('image/jpeg', 'image/png', 'image/webp').required(),
  }).unknown(false);

  const avatarCompleteSchema = Joi.object({
    path: Joi.string().max(200).required(),
  }).unknown(false);

function authError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

  function storageObjectPath(path) {
    return path.split('/').map(encodeURIComponent).join('/');
  }

  async function supabaseAdminRequest(path, { method = 'GET', body } = {}) {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      throw authError(503, 'SUPABASE_ADMIN_NOT_CONFIGURED', 'La gestión segura de la cuenta no está configurada.');
    }

    let response;
    try {
      response = await fetch(`${env.supabaseUrl.replace(/\/+$/, '')}${path}`, {
        method,
        headers: {
          apikey: env.supabaseServiceRoleKey,
          Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw authError(502, 'SUPABASE_ADMIN_UNAVAILABLE', 'No pudimos sincronizar la cuenta con Supabase.');
    }

    if (!response.ok) {
      throw authError(409, 'SUPABASE_ADMIN_UPDATE_FAILED', 'Supabase no pudo actualizar la cuenta.');
    }
    return response.status === 204 ? null : response.json();
  }

  async function createAvatarSignedUrl(path, operation, body) {
    const bucket = 'mitis-avatars';
    const storagePath = storageObjectPath(path);
    const endpoint = operation === 'upload'
      ? `/storage/v1/object/upload/sign/${bucket}/${storagePath}`
      : `/storage/v1/object/sign/${bucket}/${storagePath}`;
    const response = await supabaseAdminRequest(endpoint, {
      method: 'POST',
      body,
    });
    return response;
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

async function createAccount({
  email,
  passwordHash,
  fullName,
  organization,
  taxId,
  plan = 'esencial',
  billingCycle = 'mensual',
  aiRecommendations,
  monthlyReport,
  authUserId = null,
}) {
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
         nombre, identificacion_legal, estado_suscripcion, prueba_hasta,
         plan_codigo, ciclo_facturacion
       )
       VALUES ($1, NULLIF($2, ''), 'trial', now() + interval '7 days', $3, $4)
       RETURNING id, nombre, identificacion_legal, estado_suscripcion, prueba_hasta`,
      [organization, taxId || null, plan, billingCycle]
    );
    const organizationId = organizationResult.rows[0].id;

    const userResult = await client.query(
      `INSERT INTO usuarios (organizacion_id, id_rol, auth_user_id, email, password_hash, nombre_completo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, organizacion_id, email, nombre_completo`,
      [organizationId, roleResult.rows[0].id_rol, authUserId, email, passwordHash, fullName || null]
    );
    const user = {
      ...userResult.rows[0],
      auth_user_id: authUserId,
      rol: 'pyme',
      estado_suscripcion: organizationResult.rows[0].estado_suscripcion,
      prueba_hasta: organizationResult.rows[0].prueba_hasta,
      organizacion_nombre: organizationResult.rows[0].nombre,
      plan_codigo: plan,
      ciclo_facturacion: billingCycle,
      identificacion_legal: organizationResult.rows[0].identificacion_legal,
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
  await refreshTokens.revokeUserRefreshTokens(user.id);
  const accessToken = signAccessToken(user);
  const refresh = await refreshTokens.createRefreshToken(user.id);
  setSessionCookie(res, sessionId);
  setRefreshCookie(res, refresh.token, refresh.expiresAt);
  const authenticatedUser = publicUser(user);
  return { token: accessToken, user: authenticatedUser, usuario: authenticatedUser };
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.nombre_completo || null,
    organization: user.organizacion_nombre || null,
    taxId: user.identificacion_legal || null,
    rol: user.rol,
    role: user.rol,
    authProvider: user.auth_user_id ? 'google' : 'password',
    organizacion_id: user.organizacion_id,
    subscriptionStatus: user.estado_suscripcion,
    trialEndsAt: user.prueba_hasta,
    subscriptionPlan: user.plan_codigo || null,
    billingCycle: user.ciclo_facturacion || null,
    locale: user.idioma || 'es',
    avatarPath: user.avatar_path || null,
  };
}

router.post('/register', verifyTurnstile, validate(registerSchema), async (req, res) => {
  const {
    email, password, fullName, organization, taxId, plan, billingCycle,
    aiRecommendations, monthlyReport,
  } = req.body;
  try {
    const user = await createAccount({
      email,
      passwordHash: await hashPassword(password),
      fullName,
      organization,
      taxId,
      plan,
      billingCycle,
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
            u.nombre_completo, o.nombre AS organizacion_nombre, o.identificacion_legal,
              o.estado_suscripcion, o.prueba_hasta, o.plan_codigo,
              o.ciclo_facturacion, u.idioma, u.avatar_path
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
    if (user.auth_user_id && user.auth_user_id !== identity.id) {
      return res.status(409).json({ code: 'GOOGLE_ACCOUNT_CONFLICT', mensaje: 'Esta cuenta local ya está vinculada a otra identidad.' });
    }
    if (user.email.toLowerCase() !== identity.email) {
      if (user.auth_user_id !== identity.id) {
        return res.status(409).json({ code: 'GOOGLE_EMAIL_MISMATCH', mensaje: 'El correo de Google no coincide con el correo de esta cuenta.' });
      }
      await db.query(
        'UPDATE public.usuarios SET email = $1, actualizado_en = now() WHERE id = $2',
        [identity.email, user.id]
      );
      await db.query(
        'UPDATE public.profiles SET email = $1 WHERE id = $2',
        [identity.email, identity.id]
      );
      user = { ...user, email: identity.email };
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

router.post('/oauth/google/register', verifyTurnstile, validate(googleRegisterSchema), async (req, res, next) => {
  try {
    const identity = await getGoogleIdentity(req.body.accessToken);
    const user = await createAccount({
      email: identity.email,
      passwordHash: await hashPassword(crypto.randomBytes(32).toString('hex')),
      fullName: req.body.fullName,
      organization: req.body.organization,
      taxId: req.body.taxId,
      plan: req.body.plan,
      billingCycle: req.body.billingCycle,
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
    await client.query(
      'UPDATE public.refresh_tokens SET revoked = true WHERE user_id = $1 AND revoked = false',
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

router.post('/login', verifyTurnstile, validate(loginSchema), async (req, res) => {
  const email = req.body.email;
  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, u.auth_user_id, u.nombre_completo, u.password_hash,
            o.nombre AS organizacion_nombre, o.identificacion_legal, r.codigo AS rol,
            o.estado_suscripcion, o.prueba_hasta, o.plan_codigo,
            o.ciclo_facturacion, u.idioma, u.avatar_path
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

  return res.json(await issueSession(user, req, res));
});

router.post('/refresh', async (req, res, next) => {
  const token = req.cookies && req.cookies[refreshCookieName()];
  if (!token) {
    clearRefreshCookie(res);
    return res.status(401).json({ mensaje: 'No hay un refresh token válido.' });
  }

  try {
    const result = await refreshTokens.rotateRefreshToken(token);
    if (result.status !== 'rotated') {
      clearRefreshCookie(res);
      return res.status(401).json({ mensaje: 'El refresh token es inválido, expiró o fue revocado.' });
    }

    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
    const authenticatedUser = publicUser(result.user);
    return res.json({
      token: result.accessToken,
      user: authenticatedUser,
      usuario: authenticatedUser,
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', verifyJWT, async (req, res) => {
  // Invalidar sesión opaca si existe
  if (req.sessionId) {
    await invalidarSesion(req.sessionId);
  }
  const refreshToken = req.cookies && req.cookies[refreshCookieName()];
  await refreshTokens.revokeRefreshToken(refreshToken);
  clearSessionCookie(res);
  clearRefreshCookie(res);
  return res.json({ mensaje: 'Sesión cerrada correctamente.' });
});

router.get('/me', verifyJWT, auth.authIfBearerPresent, async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, u.auth_user_id, u.nombre_completo,
            o.nombre AS organizacion_nombre, o.identificacion_legal, r.codigo AS rol,
            o.estado_suscripcion, o.prueba_hasta, o.plan_codigo,
            o.ciclo_facturacion, u.idioma, u.avatar_path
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

router.patch('/profile', verifyJWT, validate(profileSchema), async (req, res) => {
  const { fullName, organization, taxId, locale } = req.body;
  const changesOrganization = organization !== undefined || taxId !== undefined;
  const client = await db.getClient();

  try {
    await client.query('BEGIN');
    const accountResult = await client.query(
      `SELECT u.auth_user_id, r.codigo AS rol
       FROM public.usuarios AS u
       JOIN public.roles AS r ON r.id_rol = u.id_rol
       WHERE u.id = $1 AND u.organizacion_id = $2 AND u.activo = true
       FOR UPDATE OF u`,
      [req.usuario.id, req.usuario.organizacion_id]
    );
    const account = accountResult.rows[0];
    if (!account) {
      await client.query('ROLLBACK');
      return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
    }

    if (changesOrganization && !['admin_maestro', 'admin', 'pyme'].includes(account.rol)) {
      await client.query('ROLLBACK');
      return res.status(403).json({ mensaje: 'Solo la administración de la empresa puede editar sus datos.' });
    }

    await client.query(
      `UPDATE public.usuarios
       SET nombre_completo = COALESCE($1, nombre_completo),
           idioma = COALESCE($2, idioma),
           actualizado_en = now()
       WHERE id = $3 AND organizacion_id = $4`,
      [fullName === undefined ? null : fullName, locale || null, req.usuario.id, req.usuario.organizacion_id]
    );

    if (account.auth_user_id && fullName !== undefined) {
      await client.query(
        'UPDATE public.profiles SET full_name = $1 WHERE id = $2',
        [fullName, account.auth_user_id]
      );
    }

    if (changesOrganization) {
      await client.query(
        `UPDATE public.organizaciones
         SET nombre = COALESCE($1, nombre),
             identificacion_legal = CASE WHEN $2 THEN NULLIF($3, '') ELSE identificacion_legal END,
             actualizado_en = now()
         WHERE id = $4`,
        [organization || null, taxId !== undefined, taxId || '', req.usuario.organizacion_id]
      );
      await client.query(
        `UPDATE public.companies
         SET name = COALESCE($1, name)
         WHERE id = $2`,
        [organization || null, req.usuario.organizacion_id]
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, u.auth_user_id, u.nombre_completo,
            o.nombre AS organizacion_nombre, o.identificacion_legal, r.codigo AS rol,
            o.estado_suscripcion, o.prueba_hasta, o.plan_codigo,
            o.ciclo_facturacion, u.idioma, u.avatar_path
     FROM public.usuarios AS u
     JOIN public.roles AS r ON r.id_rol = u.id_rol
     JOIN public.organizaciones AS o ON o.id = u.organizacion_id
     WHERE u.id = $1 AND u.organizacion_id = $2 AND u.activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );
  if (!rows[0]) return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
  return res.json(publicUser(rows[0]));
});

router.post('/profile/password', verifyJWT, validate(profilePasswordSchema), async (req, res) => {
  const { rows } = await db.query(
    `SELECT auth_user_id, password_hash
     FROM public.usuarios
     WHERE id = $1 AND organizacion_id = $2 AND activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );
  const account = rows[0];
  if (!account) return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });

  if (!account.auth_user_id) {
    if (!req.body.currentPassword
      || !await comparePassword(req.body.currentPassword, account.password_hash)) {
      return res.status(400).json({
        code: 'CURRENT_PASSWORD_INVALID',
        mensaje: 'La contraseña actual no es correcta.',
      });
    }
  } else {
    await supabaseAdminRequest(`/auth/v1/admin/users/${encodeURIComponent(account.auth_user_id)}`, {
      method: 'PUT',
      body: { password: req.body.password },
    });
  }

  const passwordHash = await hashPassword(req.body.password);
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE public.usuarios
       SET password_hash = $1, actualizado_en = now()
       WHERE id = $2 AND organizacion_id = $3`,
      [passwordHash, req.usuario.id, req.usuario.organizacion_id]
    );
    await client.query(
      `UPDATE public.sesiones_activas
       SET activa = false
       WHERE usuario_id = $1 AND activa = true
         AND ($2::uuid IS NULL OR id <> $2::uuid)`,
      [req.usuario.id, req.sessionId || null]
    );
    await client.query(
      `UPDATE public.refresh_tokens
       SET revoked = true
       WHERE user_id = $1 AND revoked = false
         AND ($2::text IS NULL OR token_hash <> $2::text)`,
      [
        req.usuario.id,
        req.cookies && req.cookies[refreshCookieName()]
          ? hashToken(req.cookies[refreshCookieName()])
          : null,
      ]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return res.json({ ok: true, mensaje: 'La contraseña se actualizó correctamente.' });
});

router.post('/profile/email', verifyJWT, validate(emailChangeSchema), async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.email, u.auth_user_id, u.password_hash
     FROM public.usuarios AS u
     WHERE u.id = $1 AND u.organizacion_id = $2 AND u.activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );
  const account = rows[0];
  if (!account) return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
  if (account.email.toLowerCase() === req.body.email) {
    return res.status(400).json({ mensaje: 'El nuevo correo debe ser diferente al actual.' });
  }
  if (!account.auth_user_id
    && (!req.body.currentPassword
      || !await comparePassword(req.body.currentPassword, account.password_hash))) {
    return res.status(400).json({
      code: 'CURRENT_PASSWORD_INVALID',
      mensaje: 'Confirma tu contraseña actual para solicitar el cambio de correo.',
    });
  }
  if (account.auth_user_id && (!env.supabaseUrl || !env.supabaseServiceRoleKey)) {
    return res.status(503).json({
      code: 'SUPABASE_ADMIN_NOT_CONFIGURED',
      mensaje: 'La confirmación de correo no está configurada para esta cuenta de Google.',
    });
  }
  if (!passwordResetEmail.isConfigured()) {
    return res.status(503).json({
      code: 'EMAIL_CHANGE_EMAIL_NOT_CONFIGURED',
      mensaje: 'El servicio de correo de confirmación no está disponible.',
    });
  }

  const duplicate = await db.query(
    'SELECT 1 FROM public.usuarios WHERE lower(email) = $1 AND id <> $2 LIMIT 1',
    [req.body.email, req.usuario.id]
  );
  if (duplicate.rows[0]) {
    return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo electrónico.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await db.query(
    `UPDATE public.cambios_correo_pendientes
     SET usado_en = now()
     WHERE usuario_id = $1 AND usado_en IS NULL`,
    [req.usuario.id]
  );
  await db.query(
    `INSERT INTO public.cambios_correo_pendientes
       (usuario_id, correo_nuevo, token_hash, expira_en)
     VALUES ($1, $2, $3, now() + interval '30 minutes')`,
    [req.usuario.id, req.body.email, tokenHash]
  );

  const confirmUrl = `${env.frontendUrl.replace(/\/+$/, '')}/confirmar-correo?token=${encodeURIComponent(token)}`;
  try {
    await passwordResetEmail.sendEmailChangeConfirmation({
      to: req.body.email,
      confirmUrl,
    });
  } catch (error) {
    await db.query(
      `UPDATE public.cambios_correo_pendientes
       SET usado_en = now()
       WHERE token_hash = $1 AND usado_en IS NULL`,
      [tokenHash]
    );
    console.error('No se pudo enviar el correo de confirmación de cuenta.', {
      code: error.code || 'EMAIL_CHANGE_EMAIL_FAILED',
    });
    return res.status(503).json({
      mensaje: 'No pudimos enviar el correo de confirmación. Inténtalo más tarde.',
    });
  }

  return res.json({
    ok: true,
    mensaje: 'Enviamos un enlace de confirmación al nuevo correo. El cambio se aplicará cuando lo confirmes.',
  });
});

router.post('/confirm-email', validate(confirmEmailSchema), async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const { rows } = await db.query(
    `SELECT c.usuario_id, c.correo_nuevo, u.auth_user_id
     FROM public.cambios_correo_pendientes AS c
     JOIN public.usuarios AS u ON u.id = c.usuario_id
     WHERE c.token_hash = $1 AND c.usado_en IS NULL AND c.expira_en > now()
       AND u.activo = true`,
    [tokenHash]
  );
  const pending = rows[0];
  if (!pending) {
    return res.status(400).json({ mensaje: 'El enlace no es válido o ya venció. Solicita uno nuevo.' });
  }

  if (pending.auth_user_id) {
    await supabaseAdminRequest(`/auth/v1/admin/users/${encodeURIComponent(pending.auth_user_id)}`, {
      method: 'PUT',
      body: { email: pending.correo_nuevo, email_confirm: true },
    });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const lockedToken = await client.query(
      `SELECT usuario_id, correo_nuevo
       FROM public.cambios_correo_pendientes
       WHERE token_hash = $1 AND usado_en IS NULL AND expira_en > now()
       FOR UPDATE`,
      [tokenHash]
    );
    if (!lockedToken.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(400).json({ mensaje: 'El enlace ya fue utilizado o venció.' });
    }
    await client.query(
      `UPDATE public.usuarios
       SET email = $1, actualizado_en = now()
       WHERE id = $2`,
      [lockedToken.rows[0].correo_nuevo, lockedToken.rows[0].usuario_id]
    );
    await client.query(
      `UPDATE public.profiles
       SET email = $1
       WHERE id = (SELECT auth_user_id FROM public.usuarios WHERE id = $2)`,
      [lockedToken.rows[0].correo_nuevo, lockedToken.rows[0].usuario_id]
    );
    await client.query(
      `UPDATE public.cambios_correo_pendientes
       SET usado_en = now()
       WHERE usuario_id = $1 AND usado_en IS NULL`,
      [lockedToken.rows[0].usuario_id]
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return res.json({ ok: true, mensaje: 'El correo se actualizó correctamente.' });
});

router.post('/profile/avatar-upload-url', verifyJWT, validate(avatarUploadSchema), async (req, res) => {
  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const path = `${req.usuario.id}/${crypto.randomUUID()}.${extensions[req.body.contentType]}`;
  const signedUpload = await createAvatarSignedUrl(path, 'upload', {});
  if (!signedUpload?.token) {
    throw authError(502, 'AVATAR_UPLOAD_URL_FAILED', 'No pudimos preparar la carga de la foto.');
  }
  return res.json({ path, token: signedUpload.token });
});

router.post('/profile/avatar', verifyJWT, validate(avatarCompleteSchema), async (req, res) => {
  const path = req.body.path;
  if (!path.startsWith(`${req.usuario.id}/`)) {
    return res.status(403).json({ mensaje: 'La foto no pertenece a esta cuenta.' });
  }

  const signedRead = await createAvatarSignedUrl(path, 'read', { expiresIn: 3600 });
  const signedPath = signedRead?.signedURL || signedRead?.signedUrl;
  if (typeof signedPath !== 'string') {
    throw authError(502, 'AVATAR_URL_FAILED', 'No pudimos confirmar la foto cargada.');
  }
  const avatarUrl = signedPath.startsWith('http')
    ? signedPath
    : `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1${signedPath.startsWith('/') ? signedPath : `/${signedPath}`}`;
  await db.query(
    `UPDATE public.usuarios
     SET avatar_path = $1, actualizado_en = now()
     WHERE id = $2 AND organizacion_id = $3 AND activo = true`,
    [path, req.usuario.id, req.usuario.organizacion_id]
  );
  return res.json({ path, avatarUrl });
});

router.get('/profile/avatar', verifyJWT, async (req, res) => {
  const { rows } = await db.query(
    `SELECT avatar_path
     FROM public.usuarios
     WHERE id = $1 AND organizacion_id = $2 AND activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );
  if (!rows[0]) return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
  if (!rows[0].avatar_path) return res.json({ url: null });
  const signedRead = await createAvatarSignedUrl(rows[0].avatar_path, 'read', { expiresIn: 3600 });
  const signedPath = signedRead?.signedURL || signedRead?.signedUrl;
  if (typeof signedPath !== 'string') {
    throw authError(502, 'AVATAR_URL_FAILED', 'No pudimos cargar la foto del perfil.');
  }
  const url = signedPath.startsWith('http')
    ? signedPath
    : `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1${signedPath.startsWith('/') ? signedPath : `/${signedPath}`}`;
  return res.json({ url });
});

module.exports = router;

const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const db = require('../config/db');
const env = require('../config/env');
const validate = require('../middlewares/validate');
const verifyJWT = require('../middlewares/verifyJWT');
const { comparePassword, DUMMY_PASSWORD_HASH, hashPassword } = require('../utils/passwordHash');

const router = express.Router();
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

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
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  };
  // Solo usar prefijo __Host- en HTTPS con Path=/ y sin Domain
  const cookieName = env.nodeEnv === 'production' ? '__Host-mitis-session' : 'mitis-session';
  res.cookie(cookieName, sessionId, cookieOptions);
}

function clearSessionCookie(res) {
  const cookieName = env.nodeEnv === 'production' ? '__Host-mitis-session' : 'mitis-session';
  res.clearCookie(cookieName, { path: '/', httpOnly: true, sameSite: 'strict' });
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

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    rol: user.rol,
    role: user.rol,
    organizacion_id: user.organizacion_id,
  };
}

router.post('/register', validate(registerSchema), async (req, res) => {
  const {
    email, password, organization, taxId, aiRecommendations, monthlyReport,
  } = req.body;
  const passwordHash = await hashPassword(password);
  const client = await db.getClient();

  try {
    await client.query('BEGIN');
    const roleResult = await client.query(
      'SELECT id_rol FROM roles WHERE codigo = $1',
      ['admin']
    );
    if (!roleResult.rows[0]) {
      throw new Error('No se encontró el rol de administrador requerido para el registro.');
    }

    const organizationResult = await client.query(
      `INSERT INTO organizaciones (nombre, identificacion_legal)
       VALUES ($1, NULLIF($2, ''))
       RETURNING id`,
      [organization, taxId || null]
    );
    const organizationId = organizationResult.rows[0].id;

    const userResult = await client.query(
      `INSERT INTO usuarios (organizacion_id, id_rol, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, organizacion_id, email`,
      [organizationId, roleResult.rows[0].id_rol, email, passwordHash]
    );
    const user = { ...userResult.rows[0], rol: 'admin' };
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
    return res.status(201).json({ ok: true, user: publicUser(user) });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505' && error.constraint === 'usuarios_email_lower_uidx') {
      return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese correo electrónico.' });
    }
    if (error.code === '23505' && error.constraint === 'organizaciones_identificacion_legal_key') {
      return res.status(409).json({ mensaje: 'Ya existe una organización con esa identificación legal.' });
    }
    throw error;
  } finally {
    client.release();
  }
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const email = req.body.email;
  const { rows } = await db.query(
    `SELECT u.id, u.organizacion_id, u.email, u.password_hash, r.codigo AS rol
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol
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
    `SELECT u.id, u.organizacion_id, u.email, r.codigo AS rol
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol
     WHERE u.id = $1 AND u.organizacion_id = $2 AND u.activo = true`,
    [req.usuario.id, req.usuario.organizacion_id]
  );

  if (!rows[0]) {
    return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
  }

  return res.json(publicUser(rows[0]));
});

module.exports = router;

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const db = require('../config/db');
const env = require('../config/env');
const validate = require('../middlewares/validate');
const verifyJWT = require('../middlewares/verifyJWT');

const router = express.Router();
const dummyPasswordHash = bcrypt.hashSync('invalid-login-attempt', 10);

const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).trim().lowercase().required(),
  password: Joi.string().min(1).max(128).required(),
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
  const passwordMatches = await bcrypt.compare(
    req.body.password,
    user ? user.password_hash : dummyPasswordHash
  );

  if (!user || !passwordMatches) {
    return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
  }

  const token = jwt.sign(
    { id: user.id, organizacion_id: user.organizacion_id, rol: user.rol },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' }
  );
  const authenticatedUser = publicUser(user);

  return res.json({
    token,
    user: authenticatedUser,
    usuario: authenticatedUser,
  });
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

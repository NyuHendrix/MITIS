const db = require('../../config/db');

async function verificarConsentimiento(organizacionId, usuarioId, finalidad) {
  const { rows } = await db.query(
    `SELECT * FROM consentimientos
     WHERE organizacion_id = $1 AND usuario_id = $2 AND finalidad = $3
       AND otorgado = true AND fecha_revocacion IS NULL
     ORDER BY fecha_otorgamiento DESC
     LIMIT 1`,
    [organizacionId, usuarioId, finalidad]
  );
  return rows[0] || null;
}

async function registrarConsentimiento({ organizacionId, usuarioId, finalidad, versionTerminos }) {
  const { rows } = await db.query(
    `INSERT INTO consentimientos (organizacion_id, usuario_id, finalidad, version_terminos, otorgado)
     VALUES ($1, $2, $3, $4, true)
     RETURNING *`,
    [organizacionId, usuarioId, finalidad, versionTerminos]
  );
  return rows[0];
}

async function revocarYAnonimizar(organizacionId, usuarioId, finalidad) {
  // Revocar consentimiento
  await db.query(
    `UPDATE consentimientos
     SET otorgado = false, fecha_revocacion = now(), anonimizado = true
     WHERE organizacion_id = $1 AND usuario_id = $2 AND finalidad = $3`,
    [organizacionId, usuarioId, finalidad]
  );
  // Anonimizar datos personales en la tabla de usuarios (ejemplo)
  await db.query(
    `UPDATE usuarios
     SET email = CONCAT('anonimo_', id, '@anonimo.local'),
         password_hash = 'ANONIMIZADO'
     WHERE organizacion_id = $1 AND id = $2`,
    [organizacionId, usuarioId]
  );
  return { mensaje: 'El consentimiento fue revocado y los datos personales fueron anonimizados.' };
}

module.exports = {
  verificarConsentimiento,
  registrarConsentimiento,
  revocarYAnonimizar,
};
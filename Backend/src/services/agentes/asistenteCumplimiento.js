const db = require('../../config/db');
const Joi = require('joi');
const { validar, exigirAccion } = require('./compartido');

const esquemaConsulta = Joi.object({
  usuario_id: Joi.string().guid({ version: ['uuidv4', 'uuidv5'] }),
  finalidad: Joi.string().trim().min(1).max(500),
  limite: Joi.number().integer().min(1).max(100).default(50),
}).or('usuario_id', 'finalidad');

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

async function ejecutar({ organizacionId, accion, parametros }) {
  exigirAccion(accion, 'consultar_estado');
  const filtros = validar(esquemaConsulta, parametros);
  const condiciones = ['organizacion_id = $1'];
  const valores = [organizacionId];

  for (const [columna, valor] of [
    ['usuario_id', filtros.usuario_id],
    ['finalidad', filtros.finalidad],
  ]) {
    if (valor !== undefined) {
      valores.push(valor);
      condiciones.push(`${columna} = $${valores.length}`);
    }
  }
  valores.push(filtros.limite);

  const { rows } = await db.query(
    `SELECT usuario_id, finalidad, tipo, otorgado, fecha_otorgamiento,
            fecha_revocacion, version_terminos, anonimizado
     FROM consentimientos
     WHERE ${condiciones.join(' AND ')}
     ORDER BY fecha_otorgamiento DESC
     LIMIT $${valores.length}`,
    valores
  );
  return { consentimientos: rows, fuentes: ['consentimientos'], solo_lectura: true };
}

module.exports = {
  verificarConsentimiento,
  registrarConsentimiento,
  revocarYAnonimizar,
  ejecutar,
};
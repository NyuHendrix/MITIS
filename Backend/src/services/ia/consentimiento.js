const db = require('../../config/db');

const FINALIDAD_IA = 'Recomendaciones de Breidy IA';

async function tieneConsentimientoIa(organizacionId, usuarioId) {
  const { rows } = await db.query(
    `SELECT id FROM consentimientos
     WHERE organizacion_id = $1 AND usuario_id = $2
       AND tipo = 'ai_recommendations'
       AND finalidad = 'Recomendaciones de Breidy IA'
       AND otorgado = true AND fecha_revocacion IS NULL
     ORDER BY fecha_otorgamiento DESC
     LIMIT 1`,
    [organizacionId, usuarioId]
  );
  return Boolean(rows[0]);
}

module.exports = { FINALIDAD_IA, tieneConsentimientoIa };

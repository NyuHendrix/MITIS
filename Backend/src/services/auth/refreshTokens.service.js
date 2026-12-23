const crypto = require('crypto');
const db = require('../../config/db');
const { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } = require('../../utils/jwt');

async function createRefreshToken(userId, familyId = crypto.randomUUID()) {
  const refresh = signRefreshToken(userId, familyId);
  await db.query(
    `INSERT INTO public.refresh_tokens (token_hash, user_id, family_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [hashToken(refresh.token), userId, familyId, refresh.expiresAt],
  );
  return { ...refresh, familyId };
}

async function rotateRefreshToken(token) {
  let claims;
  try {
    claims = verifyRefreshToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      try {
        claims = verifyRefreshToken(token, { ignoreExpiration: true });
      } catch (verificationError) {
        if (verificationError.name === 'JsonWebTokenError' || verificationError.name === 'InvalidTokenClaimsError') {
          return { status: 'invalid' };
        }
        throw verificationError;
      }
    } else if (error.name === 'JsonWebTokenError' || error.name === 'InvalidTokenClaimsError') {
      return { status: 'invalid' };
    } else {
      throw error;
    }
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT rt.user_id, rt.family_id, rt.expires_at, rt.revoked,
              u.activo, u.organizacion_id, u.email, u.auth_user_id, u.nombre_completo,
              u.idioma, u.avatar_path, o.nombre AS organizacion_nombre,
              o.identificacion_legal, r.codigo AS rol, o.estado_suscripcion,
              o.prueba_hasta, o.plan_codigo, o.ciclo_facturacion
       FROM public.refresh_tokens rt
       JOIN public.usuarios u ON u.id = rt.user_id
       JOIN public.roles r ON r.id_rol = u.id_rol
       JOIN public.organizaciones o ON o.id = u.organizacion_id
       WHERE rt.token_hash = $1
       FOR UPDATE OF rt, u`,
      [hashToken(token)],
    );
    const current = rows[0];
    if (!current) {
      await client.query('ROLLBACK');
      return { status: 'invalid' };
    }

    if (current.family_id !== claims.family_id || current.user_id !== claims.sub) {
      await client.query('ROLLBACK');
      return { status: 'invalid' };
    }

    if (current.revoked) {
      await client.query(
        'UPDATE public.refresh_tokens SET revoked = true WHERE family_id = $1',
        [current.family_id],
      );
      await client.query('COMMIT');
      return { status: 'reused' };
    }

    if (claims.exp * 1000 <= Date.now() || new Date(current.expires_at) <= new Date()) {
      await client.query(
        'UPDATE public.refresh_tokens SET revoked = true WHERE token_hash = $1',
        [hashToken(token)],
      );
      await client.query('COMMIT');
      return { status: 'expired' };
    }

    if (!current.activo) {
      await client.query(
        'UPDATE public.refresh_tokens SET revoked = true WHERE family_id = $1',
        [current.family_id],
      );
      await client.query('COMMIT');
      return { status: 'inactive' };
    }

    await client.query(
      'UPDATE public.refresh_tokens SET revoked = true WHERE token_hash = $1',
      [hashToken(token)],
    );
    const refresh = signRefreshToken(current.user_id, current.family_id);
    await client.query(
      `INSERT INTO public.refresh_tokens (token_hash, user_id, family_id, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [hashToken(refresh.token), current.user_id, current.family_id, refresh.expiresAt],
    );
    await client.query('COMMIT');

    return {
      status: 'rotated',
      accessToken: signAccessToken(current),
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
      user: current,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function revokeRefreshToken(token) {
  if (!token) return;
  await db.query(
    'UPDATE public.refresh_tokens SET revoked = true WHERE token_hash = $1',
    [hashToken(token)],
  );
}

async function revokeUserRefreshTokens(userId) {
  await db.query(
    'UPDATE public.refresh_tokens SET revoked = true WHERE user_id = $1 AND revoked = false',
    [userId],
  );
}

module.exports = {
  createRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeUserRefreshTokens,
};

const crypto = require('crypto');
const db = require('../../config/db');
const env = require('../../config/env');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUserId(userId) {
  if (typeof userId !== 'string' || !UUID_PATTERN.test(userId)) {
    throw new TypeError('Se requiere un userId UUID válido.');
  }
}

function getEncryptionKey() {
  if (!env.tokenEncryptionKey) {
    const error = new Error('TOKEN_ENCRYPTION_KEY no está configurada.');
    error.code = 'TOKEN_ENCRYPTION_KEY_MISSING';
    throw error;
  }
  if (!/^[\da-f]{64}$/i.test(env.tokenEncryptionKey)) {
    const error = new Error('TOKEN_ENCRYPTION_KEY debe contener 64 caracteres hexadecimales.');
    error.code = 'TOKEN_ENCRYPTION_KEY_INVALID';
    throw error;
  }
  return Buffer.from(env.tokenEncryptionKey, 'hex');
}

function toBase64Url(value) {
  return value.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value) {
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function encryptToken(token, userId) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new TypeError('El token de Google debe ser una cadena no vacía.');
  }
  assertUserId(userId);

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  cipher.setAAD(Buffer.from(userId, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return `v1:${toBase64Url(iv)}:${toBase64Url(cipher.getAuthTag())}:${toBase64Url(ciphertext)}`;
}

function decryptToken(encryptedToken, userId) {
  if (typeof encryptedToken !== 'string') {
    throw new TypeError('El token cifrado de Google no es válido.');
  }
  assertUserId(userId);
  const [version, ivValue, tagValue, ciphertextValue] = encryptedToken.split(':');
  if (version !== 'v1' || !ivValue || !tagValue || ciphertextValue === undefined) {
    throw new Error('El formato del token cifrado de Google no es válido.');
  }

  const key = getEncryptionKey();
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      fromBase64Url(ivValue)
    );
    decipher.setAAD(Buffer.from(userId, 'utf8'));
    decipher.setAuthTag(fromBase64Url(tagValue));
    return Buffer.concat([
      decipher.update(fromBase64Url(ciphertextValue)),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new Error('No se pudo descifrar el token de Google; verifica TOKEN_ENCRYPTION_KEY.');
  }
}

async function getGoogleTokensFromDb(userId) {
  assertUserId(userId);
  const { rows } = await db.query(
    `SELECT refresh_token_encrypted, access_token_encrypted, access_token_expires_at
     FROM mitis_private.google_workspace_tokens
     WHERE user_id = $1`,
    [userId]
  );
  const storedTokens = rows[0];
  if (!storedTokens) return null;

  return {
    refresh_token: decryptToken(storedTokens.refresh_token_encrypted, userId),
    access_token: storedTokens.access_token_encrypted
      ? decryptToken(storedTokens.access_token_encrypted, userId)
      : undefined,
    expiry_date: storedTokens.access_token_expires_at
      ? new Date(storedTokens.access_token_expires_at).getTime()
      : undefined,
  };
}

async function updateGoogleTokensInDb(userId, newTokens) {
  assertUserId(userId);
  if (!newTokens || typeof newTokens !== 'object') {
    throw new TypeError('Los tokens de Google no son válidos.');
  }

  const refreshToken = typeof newTokens.refresh_token === 'string' && newTokens.refresh_token
    ? encryptToken(newTokens.refresh_token, userId)
    : null;
  const accessToken = typeof newTokens.access_token === 'string' && newTokens.access_token
    ? encryptToken(newTokens.access_token, userId)
    : null;

  let retainedRefreshToken = null;
  if (!refreshToken) {
    const { rows } = await db.query(
      `SELECT refresh_token_encrypted
       FROM mitis_private.google_workspace_tokens
       WHERE user_id = $1`,
      [userId]
    );
    retainedRefreshToken = rows[0] && rows[0].refresh_token_encrypted;
    if (!retainedRefreshToken) {
      const error = new Error('Google no entregó un refresh token. Vuelve a conectar la cuenta.');
      error.code = 'GOOGLE_REFRESH_TOKEN_MISSING';
      throw error;
    }
  }

  const expiryDate = Number.isFinite(newTokens.expiry_date)
    ? new Date(newTokens.expiry_date)
    : null;
  await db.query(
    `INSERT INTO mitis_private.google_workspace_tokens AS stored
       (user_id, refresh_token_encrypted, access_token_encrypted, access_token_expires_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET
       refresh_token_encrypted = EXCLUDED.refresh_token_encrypted,
       access_token_encrypted = COALESCE(
         EXCLUDED.access_token_encrypted,
         stored.access_token_encrypted
       ),
       access_token_expires_at = COALESCE(
         EXCLUDED.access_token_expires_at,
         stored.access_token_expires_at
       ),
       updated_at = now()`,
    [userId, refreshToken || retainedRefreshToken, accessToken, expiryDate]
  );
}

module.exports = {
  decryptToken,
  encryptToken,
  getGoogleTokensFromDb,
  updateGoogleTokensInDb,
};

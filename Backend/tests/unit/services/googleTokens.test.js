process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-google-workspace-jwt-secret';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const {
  encryptToken,
  getGoogleTokensFromDb,
  updateGoogleTokensInDb,
} = require('../../../src/services/google/googleTokens.service');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';

describe('Google Workspace token storage', () => {
  beforeEach(() => {
    env.tokenEncryptionKey = 'a'.repeat(64);
    db.query.mockReset();
  });

  test('encrypts tokens before storing and decrypts them for the owning user', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await updateGoogleTokensInDb(userId, {
      refresh_token: 'refresh-secret',
      access_token: 'access-secret',
      expiry_date: 1893456000000,
    });

    const [query, parameters] = db.query.mock.calls[0];
    expect(query).toContain('mitis_private.google_workspace_tokens');
    expect(parameters[1]).not.toBe('refresh-secret');
    expect(parameters[2]).not.toBe('access-secret');

    db.query.mockResolvedValueOnce({
      rows: [{
        refresh_token_encrypted: parameters[1],
        access_token_encrypted: parameters[2],
        access_token_expires_at: parameters[3],
      }],
    });
    await expect(getGoogleTokensFromDb(userId)).resolves.toEqual({
      refresh_token: 'refresh-secret',
      access_token: 'access-secret',
      expiry_date: 1893456000000,
    });
  });

  test('retains the saved refresh token when Google only emits a new access token', async () => {
    const encryptedRefreshToken = encryptToken('refresh-secret', userId);
    db.query
      .mockResolvedValueOnce({ rows: [{ refresh_token_encrypted: encryptedRefreshToken }] })
      .mockResolvedValueOnce({ rows: [] });

    await updateGoogleTokensInDb(userId, { access_token: 'rotated-access-secret' });

    expect(db.query.mock.calls[1][1][1]).toBe(encryptedRefreshToken);
    expect(db.query.mock.calls[1][1][2]).not.toBe('rotated-access-secret');
  });

  test('refuses to create a connection without an initial refresh token', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await expect(updateGoogleTokensInDb(userId, { access_token: 'access-secret' }))
      .rejects.toMatchObject({ code: 'GOOGLE_REFRESH_TOKEN_MISSING' });
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  test('rejects invalid encryption keys rather than storing plaintext', async () => {
    env.tokenEncryptionKey = 'too-short';

    expect(() => encryptToken('refresh-secret', userId))
      .toThrow('TOKEN_ENCRYPTION_KEY debe contener 64 caracteres hexadecimales.');
    expect(db.query).not.toHaveBeenCalled();
  });

  test('binds ciphertext to its user so it cannot be moved between accounts', async () => {
    const encryptedRefreshToken = encryptToken('refresh-secret', userId);
    db.query.mockResolvedValueOnce({
      rows: [{
        refresh_token_encrypted: encryptedRefreshToken,
        access_token_encrypted: null,
        access_token_expires_at: null,
      }],
    });

    await expect(getGoogleTokensFromDb('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'))
      .rejects.toThrow('No se pudo descifrar el token de Google; verifica TOKEN_ENCRYPTION_KEY.');
  });
});

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const authRoutes = require('../../../src/routes/auth.routes');
const auth = require('../../../src/middlewares/auth');
const jwtUtils = require('../../../src/utils/jwt');
const refreshTokens = require('../../../src/services/auth/refreshTokens.service');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const familyId = 'a0d8c477-8168-4ed1-87e7-e1a5d6eeb012';

function makeClient(row) {
  const client = {
    query: jest.fn(async (query) => {
      if (query.includes('SELECT rt.user_id')) return { rows: [row] };
      return { rows: [], rowCount: 1 };
    }),
    release: jest.fn(),
  };
  db.getClient.mockResolvedValue(client);
  return client;
}

describe('JWT access and refresh tokens', () => {
  beforeEach(() => {
    db.query.mockReset().mockResolvedValue({ rows: [] });
    db.getClient.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rotates an active refresh token and stores only its SHA-256 hash', async () => {
    const refresh = jwtUtils.signRefreshToken(userId, familyId);
    const client = makeClient({
      user_id: userId,
      family_id: familyId,
      expires_at: new Date(Date.now() + 60_000),
      revoked: false,
      activo: true,
      id: userId,
      organizacion_id: organizationId,
      rol: 'admin',
    });

    const result = await refreshTokens.rotateRefreshToken(refresh.token);

    expect(result.status).toBe('rotated');
    expect(jwtUtils.verifyAccessToken(result.accessToken)).toMatchObject({
      id: userId,
      organizacion_id: organizationId,
      rol: 'admin',
      token_type: 'access',
    });
    const insert = client.query.mock.calls.find(([query]) => query.includes('INSERT INTO public.refresh_tokens'));
    expect(insert[1][0]).toMatch(/^[a-f0-9]{64}$/);
    expect(insert[1][0]).not.toBe(refresh.token);
    expect(client.query).toHaveBeenCalledWith(
      'UPDATE public.refresh_tokens SET revoked = true WHERE token_hash = $1',
      [jwtUtils.hashToken(refresh.token)],
    );
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('revokes the entire family when a revoked refresh token is reused after expiry', async () => {
    const refreshToken = jwt.sign(
      { sub: userId, family_id: familyId, token_type: 'refresh' },
      env.jwtRefreshSecret,
      { algorithm: 'HS256', expiresIn: -1 },
    );
    const client = makeClient({
      user_id: userId,
      family_id: familyId,
      expires_at: new Date(Date.now() + 60_000),
      revoked: true,
      activo: true,
    });

    const result = await refreshTokens.rotateRefreshToken(refreshToken);

    expect(result).toEqual({ status: 'reused' });
    expect(client.query).toHaveBeenCalledWith(
      'UPDATE public.refresh_tokens SET revoked = true WHERE family_id = $1',
      [familyId],
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.query.mock.calls.find(([query]) => query.includes('SELECT rt.user_id'))[0])
      .toContain('FOR UPDATE OF rt, u');
  });

  test('protects routes with access tokens and rejects missing or refresh tokens', async () => {
    const app = express();
    app.get('/private', auth, (req, res) => res.json({ user: req.user }));
    const accessToken = jwtUtils.signAccessToken({
      id: userId,
      organizacion_id: organizationId,
      rol: 'admin',
    });
    const refreshToken = jwtUtils.signRefreshToken(userId, familyId).token;
    const invalidClaims = jwt.sign(
      { id: 'not-a-uuid', organizacion_id: organizationId, rol: 'admin' },
      env.jwtSecret,
      { algorithm: 'HS256', expiresIn: '1m' },
    );

    const missing = await request(app).get('/private');
    const valid = await request(app).get('/private').set('Authorization', `Bearer ${accessToken}`);
    const refresh = await request(app).get('/private').set('Authorization', `Bearer ${refreshToken}`);
    const forbidden = await request(app).get('/private').set('Authorization', `Bearer ${invalidClaims}`);

    expect(missing.status).toBe(401);
    expect(valid.status).toBe(200);
    expect(valid.body.user).toMatchObject({ id: userId, organizacion_id: organizationId });
    expect(refresh.status).toBe(401);
    expect(forbidden.status).toBe(403);
  });

  test('sets the rotated token as an HttpOnly SameSite=Strict cookie', async () => {
    const app = express();
    app.use(cookieParser());
    app.use('/auth', authRoutes);
    jest.spyOn(refreshTokens, 'rotateRefreshToken').mockResolvedValue({
      status: 'rotated',
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      refreshExpiresAt: new Date(Date.now() + 60_000),
      user: {
        id: userId,
        organizacion_id: organizationId,
        email: 'admin@example.com',
        rol: 'admin',
      },
    });

    const response = await request(app)
      .post('/auth/refresh')
      .set('Cookie', 'mitis-refresh=old-refresh-token');

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'][0]).toContain('mitis-refresh=new-refresh-token');
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(response.headers['set-cookie'][0]).toContain('SameSite=Strict');
  });
});

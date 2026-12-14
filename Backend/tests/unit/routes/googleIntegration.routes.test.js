process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-google-workspace-jwt-secret';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@127.0.0.1:5432/test';

const mockOAuth2Client = {
  generateAuthUrl: jest.fn(),
  getToken: jest.fn(),
};

jest.mock('googleapis', () => ({
  google: {
    auth: {
      OAuth2: jest.fn(() => mockOAuth2Client),
    },
  },
}));

jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const routes = require('../../../src/routes/googleIntegration.routes');

const app = express();
app.use('/api/v1/google/oauth', routes);

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const token = jwt.sign({
  id: userId,
  organizacion_id: '26fa0e0a-3730-4708-a7f9-26266a9bd6c2',
  rol: 'admin',
}, env.jwtSecret, { algorithm: 'HS256', expiresIn: '5m' });

describe('Google Workspace OAuth routes', () => {
  beforeEach(() => {
    env.googleClientId = 'google-client-id';
    env.googleClientSecret = 'google-client-secret';
    env.googleWorkspaceRedirectUri = 'http://localhost/api/v1/google/oauth/callback';
    env.tokenEncryptionKey = 'c'.repeat(64);
    env.frontendUrl = 'http://localhost:5173';
    db.query.mockReset();
    db.query.mockImplementation(async (sql) => (
      sql.includes('SELECT estado_suscripcion')
        ? { rows: [{ estado_suscripcion: 'active' }] }
        : { rows: [] }
    ));
    mockOAuth2Client.generateAuthUrl.mockReset();
    mockOAuth2Client.getToken.mockReset();
    mockOAuth2Client.generateAuthUrl.mockImplementation(({ state }) => (
      `https://accounts.google.test/auth?state=${encodeURIComponent(state)}`
    ));
    mockOAuth2Client.getToken.mockResolvedValue({
      tokens: { refresh_token: 'refresh-secret', access_token: 'access-secret' },
    });
  });

  test('requires a MITIS session and binds OAuth state to that session, not a query userId', async () => {
    const unauthenticated = await request(app).get('/api/v1/google/oauth/connect');
    expect(unauthenticated.status).toBe(401);

    const response = await request(app)
      .get('/api/v1/google/oauth/connect?userId=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(302);
    const authUrl = new URL(response.headers.location);
    const state = jwt.verify(authUrl.searchParams.get('state'), env.jwtSecret);
    expect(state).toMatchObject({ userId, purpose: 'google_workspace_oauth' });
  });

  test('persists callback tokens for the authenticated user from signed OAuth state', async () => {
    const state = jwt.sign(
      { userId, purpose: 'google_workspace_oauth' },
      env.jwtSecret,
      { algorithm: 'HS256', expiresIn: '10m' }
    );

    const response = await request(app)
      .get('/api/v1/google/oauth/callback')
      .query({ code: 'google-auth-code', state });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(
      'http://localhost:5173/configuracion/integraciones?google=connected'
    );
    expect(db.query.mock.calls[0][1][0]).toBe(userId);
    expect(db.query.mock.calls[0][1][1]).not.toBe('refresh-secret');
  });

  test('does not exchange an authorization code with invalid state', async () => {
    const response = await request(app)
      .get('/api/v1/google/oauth/callback')
      .query({ code: 'google-auth-code', state: 'invalid' });

    expect(response.status).toBe(302);
    expect(response.headers.location).toContain('google=error');
    expect(mockOAuth2Client.getToken).not.toHaveBeenCalled();
    expect(db.query).not.toHaveBeenCalled();
  });
});

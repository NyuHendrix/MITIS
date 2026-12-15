jest.mock('../../../src/config/db', () => ({
  getClient: jest.fn(),
}));
jest.mock('../../../src/services/auth/passwordResetEmail.service', () => ({
  isConfigured: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));
jest.mock('../../../src/utils/passwordHash', () => ({
  comparePassword: jest.fn(),
  DUMMY_PASSWORD_HASH: 'dummy-hash',
  hashPassword: jest.fn(),
}));

const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const db = require('../../../src/config/db');
const passwordResetEmail = require('../../../src/services/auth/passwordResetEmail.service');
const { hashPassword } = require('../../../src/utils/passwordHash');
const env = require('../../../src/config/env');
const authRoutes = require('../../../src/routes/auth.routes');

const userId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const email = 'admin@example.com';
const client = {
  query: jest.fn(),
  release: jest.fn(),
};

const app = express();
app.use(express.json());
app.use('/api/v1/auth', authRoutes);

describe('password recovery routes', () => {
  beforeEach(() => {
    client.query.mockReset().mockResolvedValue({ rows: [] });
    client.release.mockReset();
    db.getClient.mockReset().mockResolvedValue(client);
    passwordResetEmail.isConfigured.mockReset().mockReturnValue(true);
    passwordResetEmail.sendPasswordResetEmail.mockReset().mockResolvedValue(undefined);
    hashPassword.mockReset().mockResolvedValue('new-password-hash');
    env.frontendUrl = 'https://mitis.example';
  });

  test('sends a generic recovery response and emails a hashed one-time token', async () => {
    client.query.mockImplementation(async (sql) => (
      sql.includes('SELECT id, email FROM public.usuarios')
        ? { rows: [{ id: userId, email }] }
        : { rows: [] }
    ));

    const response = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'ADMIN@example.com' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ok: true,
      mensaje: 'Si existe una cuenta asociada, recibirás un enlace para cambiar la contraseña.',
    });
    expect(passwordResetEmail.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    const [{ to, resetUrl }] = passwordResetEmail.sendPasswordResetEmail.mock.calls[0];
    expect(to).toBe(email);
    const token = new URL(resetUrl).searchParams.get('token');
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO public.password_reset_tokens'),
      [userId, crypto.createHash('sha256').update(token).digest('hex')]
    );
    expect(resetUrl).toContain('/nueva-contrasena?token=');
  });

  test('returns the same response for an unknown account without sending email', async () => {
    const response = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email });

    expect(response.status).toBe(200);
    expect(response.body.mensaje).toBe(
      'Si existe una cuenta asociada, recibirás un enlace para cambiar la contraseña.'
    );
    expect(passwordResetEmail.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  test('updates the password, consumes reset tokens, and revokes existing sessions', async () => {
    const token = 'a'.repeat(64);
    client.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT id, usuario_id')) {
        return { rows: [{ id: 'reset-id', usuario_id: userId }] };
      }
      if (sql.includes('UPDATE public.usuarios')) return { rows: [{ id: userId }] };
      return { rows: [] };
    });

    const response = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'NewSafePass9!' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(hashPassword).toHaveBeenCalledWith('NewSafePass9!');
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('SET password_hash = $1'),
      ['new-password-hash', userId]
    );
    expect(client.query).toHaveBeenCalledWith(
      'UPDATE public.sesiones_activas SET activa = false WHERE usuario_id = $1 AND activa = true',
      [userId]
    );
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('rejects expired or already-used tokens without changing the password', async () => {
    client.query.mockResolvedValue({ rows: [] });

    const response = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'b'.repeat(64), password: 'NewSafePass9!' });

    expect(response.status).toBe(400);
    expect(hashPassword).not.toHaveBeenCalled();
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
  });

  test('reports missing email configuration before looking up an account', async () => {
    passwordResetEmail.isConfigured.mockReturnValue(false);

    const response = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email });

    expect(response.status).toBe(503);
    expect(db.getClient).not.toHaveBeenCalled();
  });
});

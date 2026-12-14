jest.mock('../../../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');
const adminRoutes = require('../../../src/routes/admin.routes');

const actorId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb011';
const targetId = 'c0d8c477-8168-4ed1-87e7-e1a5d6eeb012';
const organizationId = '26fa0e0a-3730-4708-a7f9-26266a9bd6c2';
const app = express();
app.use(express.json());
app.use('/api/v1/admin', adminRoutes);

function token(role) {
  return jwt.sign(
    { id: actorId, organizacion_id: organizationId, rol: role },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

describe('Admin users API', () => {
  beforeEach(() => {
    db.query.mockReset();
    db.getClient.mockReset();
    db.query.mockResolvedValue({
      rows: [{ estado_suscripcion: 'active', prueba_hasta: null }],
    });
  });

  test('lists accounts without personal data for the admin maestro', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('SELECT estado_suscripcion')) {
        return { rows: [{ estado_suscripcion: 'active' }] };
      }
      return {
        rows: [
          { id: targetId, role: 'auditor' },
          { id: actorId, role: 'admin_maestro' },
        ],
      };
    });

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token('admin_maestro')}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      { id: targetId, accountNumber: 1, role: 'auditor' },
      { id: actorId, accountNumber: 2, role: 'admin_maestro' },
    ]);
    expect(JSON.stringify(response.body)).not.toContain('@');
  });

  test('prevents an organization admin from assigning auditor or admin roles', async () => {
    const response = await request(app)
      .patch(`/api/v1/admin/users/${targetId}/role`)
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ role: 'auditor' });

    expect(response.status).toBe(403);
    expect(db.getClient).not.toHaveBeenCalled();
  });

  test('lets the admin maestro assign auditor and synchronizes the linked profile', async () => {
    const client = {
      query: jest.fn(async (sql) => {
        if (sql.includes('SELECT u.id, u.organizacion_id, u.auth_user_id')) {
          return { rows: [{ id: targetId, organizacion_id: organizationId, auth_user_id: targetId }] };
        }
        if (sql.includes('SELECT id_rol FROM roles')) return { rows: [{ id_rol: 5 }] };
        return { rows: [], rowCount: 1 };
      }),
      release: jest.fn(),
    };
    db.getClient.mockResolvedValue(client);

    const response = await request(app)
      .patch(`/api/v1/admin/users/${targetId}/role`)
      .set('Authorization', `Bearer ${token('admin_maestro')}`)
      .send({ role: 'auditor' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: targetId, role: 'auditor' });
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO profiles'),
      [targetId, organizationId, 'auditor']
    );
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

import { describe, expect, test } from 'vitest';
import { normalizeRole, ROLE_HOME, ROLES } from '../../utils/roles.js';

describe('normalizeRole', () => {
  test.each([
    ['admin', ROLES.ADMIN, '/panel/admin'],
    ['admin_maestro', ROLES.ADMIN_MASTER, '/panel/admin'],
    ['pyme', ROLES.PYME, '/panel/cliente'],
    ['analista', ROLES.COLLABORATOR, '/panel/colaborador'],
    ['vendedor', ROLES.CLIENT, '/panel/cliente'],
    ['auditor', ROLES.AUDITOR, '/panel/auditor']
  ])('maps backend role %s to its session home', (backendRole, role, home) => {
    const sessionRole = normalizeRole(backendRole);

    expect(sessionRole).toBe(role);
    expect(ROLE_HOME[sessionRole]).toBe(home);
  });

  test('does not grant a role to an unknown backend value', () => {
    expect(normalizeRole('unknown')).toBeNull();
    expect(normalizeRole(undefined)).toBeNull();
  });
});

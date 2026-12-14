import { describe, expect, test } from 'vitest';
import { ROUTES } from '../../routes/routeConfig.js';

describe('rutas integradoras', () => {
  test('incluye nombres solicitados y estados principales', () => {
    const paths = new Set(ROUTES.map((route) => route.path));
    ['/login', '/registro', '/nueva-contrasena', '/carga-csv', '/breidy', '/documentos/:id', '/bitacoras', '/reportes', '/usuarios-roles', '/perfil', '/baja', '/estado/aprobada'].forEach((path) => {
      expect(paths.has(path)).toBe(true);
    });
  });

  test('limita al auditor a vistas de solo lectura', () => {
    const auditorRoles = (path) => ROUTES.find((route) => route.path === path)?.roles || [];

    expect(auditorRoles('/erp')).not.toContain('auditor');
    expect(auditorRoles('/agentes/cumplimiento')).not.toContain('auditor');
    expect(auditorRoles('/bitacoras')).toContain('auditor');
    expect(auditorRoles('/reportes')).toContain('auditor');
  });
});

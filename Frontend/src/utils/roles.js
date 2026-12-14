/**
 * @module src/utils/roles
 * @responsibility Constantes y ayudas de roles del frontend.
 * @requirements RF-04
 */
export const ROLES = Object.freeze({
  ADMIN_MASTER: 'admin_maestro',
  ADMIN: 'admin',
  PYME: 'pyme',
  COLLABORATOR: 'collaborator',
  CLIENT: 'client',
  AUDITOR: 'auditor'
});

export const ROLE_HOME = Object.freeze({
  [ROLES.ADMIN_MASTER]: '/panel/admin',
  [ROLES.ADMIN]: '/panel/admin',
  [ROLES.CLIENT]: '/panel/cliente',
  [ROLES.PYME]: '/panel/cliente',
  [ROLES.COLLABORATOR]: '/panel/colaborador',
  [ROLES.AUDITOR]: '/panel/auditor'
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN_MASTER]: 'Administrador maestro',
  [ROLES.ADMIN]: 'Administrador',
  [ROLES.COLLABORATOR]: 'Colaborador',
  [ROLES.PYME]: 'PYME',
  [ROLES.CLIENT]: 'Cliente',
  [ROLES.AUDITOR]: 'Auditor'
});

const BACKEND_ROLE_MAP = Object.freeze({
  analista: ROLES.COLLABORATOR,
  vendedor: ROLES.CLIENT,
  colaborador: ROLES.COLLABORATOR,
  pyme: ROLES.PYME,
  collaborator: ROLES.COLLABORATOR,
  client: ROLES.CLIENT
});

export function normalizeRole(role) {
  if (typeof role !== 'string') return null;
  const normalizedRole = role.trim().toLowerCase();
  if (Object.values(ROLES).includes(normalizedRole)) return normalizedRole;
  return BACKEND_ROLE_MAP[normalizedRole] || null;
}
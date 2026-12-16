/**
 * @module src/hooks/useRole
 * @responsibility Ayudas de visibilidad RBAC en el frontend.
 * @requirements RF-04, RNF-02
 */
import { useAuth } from '../context/AuthContext.jsx';

const ACTION_ROLES = {
  upload: ['admin', 'admin_maestro', 'collaborator', 'client'],
  manageUsers: ['admin', 'admin_maestro'],
  manageCatalog: ['admin', 'admin_maestro', 'collaborator'],
  viewAudit: ['auditor', 'admin', 'admin_maestro'],
  manageReports: ['admin', 'admin_maestro', 'client'],
  viewReports: ['admin', 'admin_maestro', 'client', 'auditor']
};

export default function useRole() {
  const { role } = useAuth();
  return {
    role,
    hasRole: (...roles) => Boolean(role && roles.includes(role)),
    can: (action) => Boolean(ACTION_ROLES[action]?.includes(role)),
    isAuditor: role === 'auditor'
  };
}

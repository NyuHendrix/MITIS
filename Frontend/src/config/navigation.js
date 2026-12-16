/**
 * @module src/config/navigation
 * @responsibility Fuente única del menú lateral por rol.
 * @requirements RF-04, RNF-02
 */
import { ROLES } from '../utils/roles.js';

const account = [
  { to: '/cuenta/perfil', label: 'Mi perfil', icon: 'user' },
  { to: '/cuenta/privacidad', label: 'Privacidad', icon: 'shield' },
  { to: '/cuenta/baja', label: 'Baja de cuenta', icon: 'close' }
];

const adminNavigation = [
  { to: '/panel/admin', label: 'Panel', icon: 'home' },
  { to: '/ventas/cargar', label: 'Cargar CSV', icon: 'upload' },
  { to: '/ventas/historial', label: 'Historial CSV', icon: 'history' },
  { to: '/catalogo', label: 'Catálogo', icon: 'box' },
  { to: '/erp', label: 'ERP adaptable', icon: 'flow' },
  { to: '/breidy', label: 'Breidy', icon: 'chat' },
  { to: '/agentes', label: 'Agentes', icon: 'spark' },
  { to: '/integraciones', label: 'Divisas', icon: 'link' },
  { to: '/reportes', label: 'Reportes', icon: 'doc' },
  { to: '/admin/usuarios', label: 'Usuarios y roles', icon: 'users' },
  { to: '/admin/organizaciones', label: 'Organizaciones', icon: 'shield' },
  { to: '/catalogo', label: 'Catálogo', icon: 'doc' },
  { to: '/admin/agentes', label: 'Agentes y accesos', icon: 'shield' },
  { to: '/admin/solicitudes', label: 'Solicitudes', icon: 'doc' },
  { to: '/admin/solicitudes-tokens', label: 'Tokens adicionales', icon: 'spark' },
  { to: '/admin/automatizaciones', label: 'Automatizaciones', icon: 'flow' },
  ...account
];

const clientNavigation = [
  { to: '/panel/cliente', label: 'Panel', icon: 'home' },
  { to: '/ventas/cargar', label: 'Cargar CSV', icon: 'upload' },
  { to: '/ventas/historial', label: 'Historial CSV', icon: 'history' },
  { to: '/breidy', label: 'Breidy', icon: 'chat' },
  { to: '/agentes', label: 'Agentes', icon: 'spark' },
  { to: '/integraciones', label: 'Divisas', icon: 'link' },
  { to: '/reportes', label: 'Reportes', icon: 'doc' },
  ...account
];

export const NAV_BY_ROLE = Object.freeze({
  [ROLES.ADMIN_MASTER]: adminNavigation,
  [ROLES.ADMIN]: adminNavigation,
  [ROLES.COLLABORATOR]: [
    { to: '/panel/colaborador', label: 'Panel', icon: 'home' },
    { to: '/ventas/cargar', label: 'Cargar CSV', icon: 'upload' },
    { to: '/ventas/historial', label: 'Historial CSV', icon: 'history' },
    { to: '/catalogo', label: 'Catálogo', icon: 'box' },
    { to: '/breidy', label: 'Breidy', icon: 'chat' },
    { to: '/agentes', label: 'Agentes', icon: 'spark' },
    { to: '/integraciones', label: 'Divisas', icon: 'link' },
    ...account
  ],
  [ROLES.CLIENT]: clientNavigation,
  [ROLES.PYME]: clientNavigation,
  [ROLES.AUDITOR]: [
    { to: '/panel/auditor', label: 'Panel', icon: 'home' },
    { to: '/auditoria/bitacoras', label: 'Bitácoras', icon: 'doc' },
    { to: '/auditoria/ejecuciones', label: 'Ejecuciones', icon: 'flow' },
    { to: '/auditoria/integraciones', label: 'Integraciones', icon: 'link' },
    { to: '/reportes', label: 'Reportes', icon: 'doc' },
    ...account
  ]
});

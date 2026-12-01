/**
 * @module src/components/layout/Sidebar
 * @responsibility Navegación lateral filtrada por rol y acciones de sesión.
 * @requirements RF-04, RNF-06
 */
import { NavLink } from 'react-router-dom';
import { NAV_BY_ROLE } from '../../config/navigation.js';
import { ROLE_LABELS } from '../../utils/roles.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const items = NAV_BY_ROLE[user?.role] || [];
  const iconMap = {
    home: '◫', upload: '⇧', history: '↺', box: '◇', chat: '✦', spark: '✧',
    link: '⌁', doc: '▤', users: '◎', shield: '◇', flow: '⟳', user: '○', close: '×'
  };
  const groups = {
    governance: items.filter((item) => ['/panel/admin','/ventas/cargar','/ventas/historial','/catalogo','/breidy','/agentes','/integraciones','/reportes','/panel/colaborador','/panel/cliente','/panel/auditor'].includes(item.to)),
    compliance: items.filter((item) => ['/admin/usuarios','/admin/agentes','/admin/solicitudes','/admin/automatizaciones','/auditoria/bitacoras','/auditoria/ejecuciones','/auditoria/integraciones','/cuenta/perfil','/cuenta/privacidad','/cuenta/baja'].includes(item.to))
  };
  return (
    <aside className="mitis-sidebar">
      <div className="mitis-sidebar__brand"><img src="/src/img/MITIS-Logo.jpeg" alt="" /><span><strong>MITIS</strong><small>sereno · eficaz</small></span></div>
      <nav className="mitis-sidebar__nav" aria-label="Navegación principal">
        <p>GOBERNANZA & CONTROL</p>
        {groups.governance.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? 'active' : ''}><b>{iconMap[item.icon]}</b>{item.label}</NavLink>)}
        {groups.compliance.length > 0 && <><p>CUMPLIMIENTO COSTA RICA</p>{groups.compliance.map((item) => <NavLink key={item.to} to={item.to} className={({ isActive }) => isActive ? 'active' : ''}><b>{iconMap[item.icon]}</b>{item.label}</NavLink>)}</>}
      </nav>
      <div className="mitis-node">
        <span>REGIÓN</span><strong>Nodo San José CR-01</strong>
        <small>Latencia 42 ms</small>
        <em>Modo determinista ACTIVO</em>
      </div>
    </aside>
  );
}

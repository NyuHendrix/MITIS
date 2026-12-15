/**
 * @module src/components/layout/Sidebar
 * @responsibility Navegación lateral filtrada por rol y acciones de sesión.
 * @requirements RF-04, RNF-06
 */
import { useMemo } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  History,
  LayoutDashboard,
  Link as LinkIcon,
  MessageCircle,
  Package,
  Shield,
  Sparkles,
  Upload,
  UserRound,
  X
} from 'lucide-react';
import BranchedMenu from '../BranchedMenu.jsx';
import { NAV_BY_ROLE } from '../../config/navigation.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../utils/roles.js';

const EMPTY_ITEMS = [];
const ICONS = {
  home: LayoutDashboard,
  upload: Upload,
  history: History,
  box: Package,
  chat: MessageCircle,
  spark: Sparkles,
  link: LinkIcon,
  doc: FileText,
  user: UserRound,
  shield: Shield,
  close: X
};

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isPyme = user?.role === ROLES.PYME;
  const items = NAV_BY_ROLE[user?.role] || (isPyme ? NAV_BY_ROLE[ROLES.CLIENT] : EMPTY_ITEMS);
  const groups = useMemo(() => {
    const governanceRoutes = ['/panel/admin', '/ventas/cargar', '/ventas/historial', '/catalogo', '/breidy', '/agentes', '/integraciones', '/reportes', '/panel/colaborador', '/panel/cliente', '/panel/auditor'];
    const complianceRoutes = ['/admin/usuarios', '/admin/agentes', '/admin/solicitudes', '/admin/automatizaciones', '/auditoria/bitacoras', '/auditoria/ejecuciones', '/auditoria/integraciones', '/cuenta/perfil', '/cuenta/privacidad', '/cuenta/baja'];
    return [
      { value: 'governance', label: 'Gobernanza & control', routes: governanceRoutes },
      { value: 'compliance', label: 'Cumplimiento Costa Rica', routes: complianceRoutes }
    ].map((group) => ({
      ...group,
      children: items
        .filter((item) => group.routes.includes(item.to))
        .map((item) => ({ value: item.to, label: item.label }))
    })).filter((group) => group.children.length > 0);
  }, [items]);
  const activeItem = items.find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)) || items[0];
  const activeGroup = groups.findIndex((group) => group.children.some((item) => item.value === activeItem?.to));

  return (
    <aside className="mitis-sidebar">
      <div className="mitis-sidebar__brand"><img src="/src/img/MITIS-Logo.jpeg" alt="" /><span><strong>MITIS</strong><small>sereno · eficaz</small></span></div>
      <div className={`mitis-sidebar__menu${isPyme ? ' mitis-sidebar__menu--flat' : ''}`}>
        {isPyme ? (
          <nav aria-label="Navegación principal">
            {items.map((item) => {
              const Icon = ICONS[item.icon] || FileText;
              return (
                <NavLink key={item.to} to={item.to} end={item.to === '/panel/cliente'}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        ) : (
          <BranchedMenu
            key={`${user?.role || ''}:${location.pathname}`}
            ariaLabel="Navegación principal"
            items={groups}
            defaultOpen={Math.max(activeGroup, 0)}
            defaultActive={activeItem?.to || ''}
            onSelect={(path) => navigate(path)}
            color="#EEF3EF"
            accentColor="#D9E3DA"
            lineColor="rgba(255,255,255,.16)"
            width={220}
            rowHeight={40}
            indent={34}
            fontSize={12}
          />
        )}
      </div>
      {!isPyme && <div className="mitis-node">
        <span>REGIÓN</span><strong>Nodo San José CR-01</strong>
        <small>Latencia 42 ms</small>
        <em>Modo determinista ACTIVO</em>
      </div>}
    </aside>
  );
}

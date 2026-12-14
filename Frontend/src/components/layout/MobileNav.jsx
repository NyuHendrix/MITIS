import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Sparkles, Upload, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function MobileNav() {
  const { role } = useAuth();
  if (role === 'auditor') {
    return (
      <nav className="mitis-mobile-nav" aria-label="Navegación móvil">
        <NavLink to="/panel/auditor"><LayoutDashboard size={19} /><span>Inicio</span></NavLink>
        <NavLink to="/auditoria/bitacoras"><SlidersHorizontal size={19} /><span>Bitácoras</span></NavLink>
        <NavLink to="/auditoria/ejecuciones"><Sparkles size={19} /><span>Ejecuciones</span></NavLink>
        <NavLink to="/reportes"><Upload size={19} /><span>Reportes</span></NavLink>
        <NavLink to="/cuenta/perfil"><SlidersHorizontal size={19} /><span>Cuenta</span></NavLink>
      </nav>
    );
  }
  return (
    <nav className="mitis-mobile-nav" aria-label="Navegación móvil">
      <NavLink to="/panel"><LayoutDashboard size={19} /><span>Inicio</span></NavLink>
      <NavLink to="/ventas/cargar"><Upload size={19} /><span>Cargas</span></NavLink>
      <NavLink to="/breidy" className="mitis-mobile-nav__breidy" aria-label="Breidy"><img src="/src/img/chatBot.jpeg" alt="" /></NavLink>
      <NavLink to="/agentes"><Sparkles size={19} /><span>Agentes</span></NavLink>
      <NavLink to="/cuenta/perfil"><SlidersHorizontal size={19} /><span>Ajustes</span></NavLink>
    </nav>
  );
}

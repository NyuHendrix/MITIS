import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Search, Sparkles, Upload, SlidersHorizontal } from 'lucide-react';

export default function MobileNav() {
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

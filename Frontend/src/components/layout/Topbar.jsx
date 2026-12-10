import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { NAV_BY_ROLE } from '../../config/navigation.js';
import { ROLE_LABELS, ROLES } from '../../utils/roles.js';
import ElectricBorder from '../ElectricBorder.jsx';
import CommandPalette from '../navigation/CommandPalette.jsx';
import GooeyNav from '../GooeyNav.jsx';

export default function Topbar() {
  const { user, setDemoRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const quickLinks = (NAV_BY_ROLE[user?.role] || []).slice(0, 4).map((item) => ({
    label: item.label,
    href: '#',
    to: item.to
  }));
  const activeQuickLink = quickLinks.findIndex((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));

  useEffect(() => {
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
      if (!event.metaKey && !event.ctrlKey && event.key.toLowerCase() === 'g') {
        window.__mitisGPressed = true;
        window.setTimeout(() => { window.__mitisGPressed = false; }, 700);
      } else if (window.__mitisGPressed && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        navigate('/panel');
      } else if (window.__mitisGPressed && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        navigate('/carga-csv');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate]);

  const toggleTheme = () => {
    const nextIsDark = !isDark;
    setIsDark(nextIsDark);
    document.documentElement.classList.toggle('dark', nextIsDark);
    try {
      localStorage.setItem('mitis-theme', nextIsDark ? 'Noche del perezoso' : 'Claro');
    } catch {
      // La apariencia se conserva durante la sesión aunque storage no esté disponible.
    }
  };

  const breidyRequest = (
    <button
      className={`mitis-topbar__search${user?.role === ROLES.ADMIN ? ' mitis-topbar__search--electric' : ''}`}
      type="button"
      onClick={() => setOpen(true)}
    >
      <Search size={16} />
      <span>Pregúntale a Breidy…</span>
      <kbd>⌘K</kbd>
    </button>
  );

  return (
    <>
      <header className="mitis-topbar">
        {user?.role === ROLES.ADMIN ? (
          <ElectricBorder
            className="mitis-topbar__electric"
            color="#7DF9D0"
            speed={0.8}
            chaos={0.45}
            spread={0.65}
            thickness={1.5}
            strands={3}
            glow={0.8}
            intensity={0.9}
            borderRadius={14}
          >
            {breidyRequest}
          </ElectricBorder>
        ) : breidyRequest}
        {quickLinks.length > 0 && (
          <div className="mitis-topbar__nav">
            <GooeyNav
              ariaLabel="Navegación rápida"
              items={quickLinks}
              activeIndex={Math.max(activeQuickLink, 0)}
              onChange={(_, item) => navigate(item.to)}
              theme={isDark ? 'dark' : 'light'}
              color={isDark ? '#7FA383' : '#3D5A45'}
              activeTextColor="#FFFFFF"
              size="sm"
              frame={false}
            />
          </div>
        )}
        <div className="mitis-topbar__right">
          <div className="mitis-bccr"><small>BCCR</small><span>Compra ₡512,40 · Venta ₡519,85</span></div>
          <span className="mitis-sync">Sincronizado ATV</span>
          {import.meta.env.DEV && (
            <label className="mitis-role-demo" aria-label="Rol de demostración">
              <span>Rol demo</span>
              <select value={user?.role || ROLES.ADMIN} onChange={(event) => setDemoRole(event.target.value)}>
                {Object.values(ROLES).map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
              </select>
            </label>
          )}
          <button
            className="mitis-icon-button mitis-theme-toggle"
            type="button"
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            aria-pressed={isDark}
            onClick={toggleTheme}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="mitis-icon-button" aria-label="Notificaciones"><Bell size={18} /></button>
          <div className="mitis-profile">
            <span className="mitis-avatar">{user?.fullName?.slice(0, 1).toUpperCase() || 'M'}</span>
            <span><strong>{user?.fullName || 'Moisés Navarro'}</strong><small>{ROLE_LABELS[user?.role] || 'Administrador'}</small></span>
          </div>
        </div>
      </header>
      <CommandPalette open={open} onClose={() => setOpen(false)} />
    </>
  );
}

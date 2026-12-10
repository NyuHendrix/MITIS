import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABELS, ROLES } from '../../utils/roles.js';
import CommandPalette from '../navigation/CommandPalette.jsx';

export default function Topbar() {
  const { user, setDemoRole } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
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

  return (
    <>
      <header className="mitis-topbar">
        <button className="mitis-topbar__search" type="button" onClick={() => setOpen(true)}>
          <Search size={16} />
          <span>Pregúntale a Breidy…</span>
          <kbd>⌘K</kbd>
        </button>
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

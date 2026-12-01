import { useEffect, useState } from 'react';
import { Bell, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABELS } from '../../utils/roles.js';
import CommandPalette from '../navigation/CommandPalette.jsx';

export default function Topbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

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

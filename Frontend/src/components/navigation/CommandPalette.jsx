import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Search, Sparkles, Users, FileText, ShieldCheck } from 'lucide-react';

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('Todas');
  if (!open) return null;
  const go = (path) => { onClose(); navigate(path); };
  return (
    <div className="mitis-command-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="mitis-command" role="dialog" aria-modal="true" aria-label="Paleta de comandos" onMouseDown={(event) => event.stopPropagation()}>
        <div className="mitis-command__search"><Search size={17} /><input autoFocus placeholder="Paleta de comandos" /><kbd>Esc</kbd></div>
        <div className="mitis-command__tabs">
          {['Todas','Preguntas Breidy','Pantallas','Acciones'].map((item) => <button type="button" className={tab === item ? 'active' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}
        </div>
        <div className="mitis-command__health"><Sparkles size={16} /><span><small>Salud financiera en calma</small><strong>₡4.820.500</strong></span></div>
        <div className="mitis-command__body">
          <section>
            <p>Preguntas sugeridas a Breidy</p>
            {['¿Cuál fue mi margen por producto el mes pasado?','¿Cuánto vendí el fin de semana pasado?','Calcular diferencial cambiario con BCCR hoy'].map((question) => <button type="button" key={question} onClick={() => go('/breidy')}><Sparkles size={15} /><span>{question}</span></button>)}
          </section>
          <section>
            <p>Accesos rápidos</p>
            <button type="button" onClick={() => go('/panel')}><LayoutDashboard size={15} /><span>Dashboard</span><kbd>G D</kbd></button>
            <button type="button" onClick={() => go('/catalogo')}><Users size={15} /><span>Catálogo</span><kbd>G C</kbd></button>
            <button type="button" onClick={() => go('/reportes')}><FileText size={15} /><span>Reportes</span></button>
          </section>
        </div>
        <div className="mitis-command__footer"><span>Navegar <kbd>↑ ↓</kbd></span><span>Seleccionar <kbd>↵</kbd></span><span><ShieldCheck size={13} /> Agentes activos</span></div>
      </div>
    </div>
  );
}

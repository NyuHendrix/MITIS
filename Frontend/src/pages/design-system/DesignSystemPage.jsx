import { useEffect, useState } from 'react';
import {
  ArrowRight, Bell, Check, ChevronRight, CircleHelp, LayoutDashboard,
  Search, ShieldCheck, SlidersHorizontal, Sparkles, Users
} from 'lucide-react';

const mascot = {
  approved: '/src/img/approved.jpeg',
  denied: '/src/img/Dennied.jpeg',
  processing: '/src/img/Loading.jpeg'
};

function StatusChip({ tone = 'operativo', children }) {
  return <span className={`ds-chip ds-chip--${tone}`}><span />{children}</span>;
}

function RoleChip({ children }) {
  return <span className="ds-role-chip">{children}</span>;
}

function MetricCard({ label, value, delta, icon: Icon, accent }) {
  return (
    <article className="ds-metric">
      <div className="ds-metric__head">
        <span>{label}</span>
        <span className="ds-metric__icon" style={{ '--accent': accent }}><Icon size={18} /></span>
      </div>
      <strong>{value}</strong>
      <small><ArrowRight size={13} /> {delta}</small>
    </article>
  );
}

function Section({ eyebrow, title, children, className = '' }) {
  return (
    <section className={`ds-section ${className}`}>
      <div className="ds-section__heading">
        <span>{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Field({ label, icon: Icon, error, password, value = 'Café Central 2026', hint }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className={`ds-field ${error ? 'ds-field--error' : ''}`}>
      <span>{label}</span>
      <div className="ds-field__control">
        {Icon && <Icon size={17} />}
        <input
          type={password && !visible ? 'password' : 'text'}
          value={password ? 'BreidyCosta1!' : value}
          readOnly
          aria-invalid={error ? 'true' : undefined}
        />
        {password && (
          <button type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(!visible)}>
            <CircleHelp size={17} />
          </button>
        )}
      </div>
      {error ? <small>{hint}</small> : hint && <small>{hint}</small>}
    </label>
  );
}

function CommandPalette({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="ds-command-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="ds-command" role="dialog" aria-modal="true" aria-label="Paleta de comandos" onMouseDown={(e) => e.stopPropagation()}>
        <div className="ds-command__search">
          <Search size={18} />
          <input autoFocus placeholder="Pregúntale a Breidy…" aria-label="Buscar" />
          <kbd>Esc</kbd>
        </div>
        <div className="ds-command__body">
          <div>
            <p className="ds-command__label">Preguntas sugeridas a Breidy</p>
            {[
              '¿Cuál fue mi margen por producto el mes pasado?',
              '¿Cuánto vendí el fin de semana pasado?',
              'Calcular diferencial cambiario con BCCR hoy'
            ].map((question) => (
              <button className="ds-command__question" key={question} onClick={() => onClose()}>
                <Sparkles size={16} /><span>{question}</span><ChevronRight size={16} />
              </button>
            ))}
          </div>
          <div>
            <p className="ds-command__label">Ir a pantalla o módulo</p>
            <button className="ds-command__module"><LayoutDashboard size={16} /><span>Dashboard</span><kbd>G D</kbd></button>
            <button className="ds-command__module"><SlidersHorizontal size={16} /><span>Catálogo</span><kbd>G C</kbd></button>
          </div>
        </div>
        <div className="ds-command__footer">
          <span>Navegar <kbd>↑ ↓</kbd></span><span>Seleccionar <kbd>↵</kbd></span><span><Sparkles size={13} /> Agentes</span>
        </div>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  const [dark, setDark] = useState(false);
  const [commandOpen, setCommandOpen] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const handleKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div className="ds-app">
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <header className="ds-topbar">
        <div className="ds-topbar__brand">
          <img src="/src/img/MITIS-Logo.jpeg" alt="MITIS" />
          <span>MITIS</span>
          <StatusChip tone="operativo">Sereno</StatusChip>
        </div>
        <button className="ds-search" onClick={() => setCommandOpen(true)}><Search size={16} /><span>Pregúntale a Breidy…</span><kbd>⌘K</kbd></button>
        <div className="ds-topbar__actions">
          <div className="ds-rate"><small>BCCR</small><span>Compra ₡512,40 · Venta ₡519,85</span></div>
          <span className="ds-sync"><Check size={13} /> Sincronizado ATV</span>
          <button aria-label="Notificaciones"><Bell size={18} /></button>
          <button className="ds-avatar" aria-label="Perfil de Ana Vargas">AV</button>
        </div>
      </header>

      <main className="ds-main">
        <div className="ds-page-heading">
          <div>
            <p>SISTEMA DE DISEÑO MITIS</p>
            <h1>Tu calma, a la velocidad de la luz.</h1>
          </div>
          <div className="ds-theme-switch" aria-label="Tema">
            <button className={!dark ? 'active' : ''} onClick={() => setDark(false)}>Claro</button>
            <button className={dark ? 'active' : ''} onClick={() => setDark(true)}>Noche del perezoso</button>
          </div>
        </div>

        <Section eyebrow="01 / PRIMITIVOS" title="Botones e inputs">
          <div className="ds-grid ds-grid--buttons">
            <div className="ds-demo"><button className="ds-button ds-button--primary">Continuar <ArrowRight size={17} /></button><button className="ds-button ds-button--secondary"><SlidersHorizontal size={16} /> Filtros</button><button className="ds-button ds-button--ghost">Cancelar</button></div>
            <Field label="Nombre de empresa" icon={Users} value="Café Central S.A." hint="Datos visibles en comprobantes." />
            <Field label="Contraseña" password hint="Use mayúsculas, números y símbolos." />
            <Field label="Cédula jurídica" icon={ShieldCheck} error value="3-101-xxxxxx" hint="Verifique el número de identificación." />
          </div>
        </Section>

        <Section eyebrow="02 / ESTADOS" title="Chips, pasos y progreso">
          <div className="ds-grid ds-grid--states">
            <div className="ds-demo ds-demo--chips">
              <StatusChip>Operativo</StatusChip><StatusChip tone="listo">Listo</StatusChip>
              <StatusChip tone="completado">Completado</StatusChip><StatusChip tone="curso">En curso…</StatusChip>
              <StatusChip tone="lectura">Solo lectura</StatusChip>
            </div>
            <div className="ds-demo ds-demo--roles">
              <RoleChip>Administrador</RoleChip><RoleChip>Colaborador</RoleChip><RoleChip>Cliente</RoleChip><RoleChip>Auditor</RoleChip>
            </div>
            <div className="ds-progress-card">
              <div className="ds-stepper"><span>Paso 1 de 3</span><strong>Datos generales</strong></div>
              <div className="ds-progress"><span style={{ width: '33%' }} /></div>
              <div className="ds-progress-label"><span>33% completado</span><span>Siguiente: comprobantes</span></div>
            </div>
            <div className="ds-strength">
              <div className="ds-strength__head"><span>Fortaleza</span><strong>Alta</strong></div>
              <div className="ds-strength__bars">{[1,2,3,4].map((n) => <span key={n} className={n < 4 ? 'active' : ''} />)}</div>
            </div>
            <div className="ds-otp" aria-label="Código de verificación"><input value="4" readOnly /><input value="8" readOnly /><input value="2" readOnly /><input value="1" readOnly /><input value="" readOnly /><input value="" readOnly /></div>
          </div>
        </Section>

        <Section eyebrow="03 / DATOS" title="Tarjetas de métrica">
          <div className="ds-metric-grid">
            <MetricCard label="Ventas de noviembre" value="₡450.000,00" delta="+12,4%" icon={LayoutDashboard} accent="#7FA383" />
            <MetricCard label="Margen bruto" value="₡128.540,00" delta="+5,8%" icon={ShieldCheck} accent="#C99A3F" />
            <MetricCard label="Comprobantes" value="1.284" delta="+38 este mes" icon={Check} accent="#6F95AE" />
            <MetricCard label="Clientes activos" value="184" delta="+14 nuevos" icon={Users} accent="#9288B8" />
          </div>
        </Section>

        <Section eyebrow="04 / ESTADOS DE BREIDY" title="Mascota y navegación">
          <div className="ds-grid ds-grid--mascots">
            {[
              ['approved', 'Aprobado', 'Documento validado'],
              ['denied', 'Acceso denegado', 'Permisos insuficientes'],
              ['processing', 'Procesando', 'Analizando comprobantes']
            ].map(([key, title, caption]) => (
              <article className="ds-mascot-card" key={key}>
                <img src={mascot[key]} alt={title} />
                <div><strong>{title}</strong><span>{caption}</span></div>
              </article>
            ))}
          </div>
          <div className="ds-navigation-demo">
            <aside className="ds-sidebar">
              <div className="ds-sidebar__brand"><img src="/src/img/MITIS-Logo.jpeg" alt="" /><span>MITIS</span></div>
              <p>GOBERNANZA & CONTROL</p>
              <a className="active"><LayoutDashboard size={17} />Dashboard</a>
              <a><Users size={17} />Usuarios</a>
              <a><ShieldCheck size={17} />Agentes</a>
              <p>CUMPLIMIENTO COSTA RICA</p>
              <a><Check size={17} />Comprobantes</a>
              <div className="ds-node"><span>REGIÓN</span><strong>San José CR-01</strong><small>Latencia 42 ms · Determinista ACTIVO</small></div>
            </aside>
            <div className="ds-mobile-nav" aria-label="Navegación móvil">
              <button><LayoutDashboard size={19} /><span>Inicio</span></button>
              <button><ShieldCheck size={19} /><span>Agentes</span></button>
              <button className="ds-mobile-nav__breidy" aria-label="Abrir Breidy"><img src="/src/img/chatBot.jpeg" alt="" /></button>
              <button><Check size={19} /><span>Reportes</span></button>
              <button><SlidersHorizontal size={19} /><span>Ajustes</span></button>
            </div>
          </div>
        </Section>

        <footer className="ds-footer">
          <div><strong>© 2026 MITIS Costa Rica.</strong><span>Sereno en apariencia, eficaz en resultado.</span></div>
          <nav><a>Centro de Asistencia</a><a>Comprobantes Electrónicos</a><a>Privacidad</a></nav>
          <div className="ds-seals">
            <span>Pura Vida Data Security · Costa Rica</span>
            <span>Protección de datos conforme a la Ley N.° 8968</span>
            <span>Cifrado SHA-256 / TLS 1.3</span>
            <span>Hacienda ATV v4.4 conectado</span>
          </div>
        </footer>
      </main>
    </div>
  );
}

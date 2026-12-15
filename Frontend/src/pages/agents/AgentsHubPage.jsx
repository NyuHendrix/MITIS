import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, FileSearch, FileSpreadsheet, FileText, MessageSquareText, ShieldCheck, Sparkles, TrendingUp, Calculator, Image } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const DETAILS = {
  breidy: { category: 'Asistencia', path: '/breidy', icon: Bot },
  lector_facturas: { category: 'Facturas', path: '/agentes/lector-facturas', icon: FileSearch },
  analista_margenes: { category: 'Análisis', path: '/agentes/analista-margen', icon: TrendingUp },
  analista_reportes: { category: 'Reportes', path: '/agentes/narrador-reportes', icon: FileText },
  chat_documentos: { category: 'Documentos', path: '/agentes/chat-documentos', icon: MessageSquareText },
  generador_multimedia: { category: 'Reportes', path: '/agentes/pulso-sereno', icon: Image },
  asistente_soporte: { category: 'Asistencia', path: '/agentes/asistente-soporte', icon: Sparkles },
  cumplimiento: { category: 'Fiscal', path: '/agentes/cumplimiento', icon: ShieldCheck },
  asistente_contable: { category: 'Análisis', path: '/agentes/asistente-contable', icon: Calculator },
  mapeo_csv: { category: 'Análisis', path: '/agentes/mapa-csv', icon: FileSpreadsheet }
};
const ROLE_LABELS = {
  admin_maestro: 'Administrador maestro',
  admin: 'Administrador',
  pyme: 'Cliente',
  colaborador: 'Colaborador',
  analista: 'Colaborador',
  collaborator: 'Colaborador',
  vendedor: 'Cliente',
  client: 'Cliente',
  auditor: 'Auditor'
};
const ROLE_ALIASES = {
  admin: ['admin', 'admin_maestro'],
  admin_maestro: ['admin', 'admin_maestro'],
  collaborator: ['analista', 'collaborator', 'colaborador'],
  colaborador: ['analista', 'collaborator', 'colaborador'],
  client: ['vendedor', 'client', 'pyme'],
  pyme: ['vendedor', 'client', 'pyme'],
  auditor: ['auditor']
};
const CATEGORIES = ['Todos', 'Análisis', 'Facturas', 'Documentos', 'Fiscal', 'Reportes', 'Asistencia'];

export default function AgentsHubPage() {
  const navigate = useNavigate();
  const { role: currentRole } = useAuth();
  const [agents, setAgents] = useState([]);
  const [category, setCategory] = useState('Todos');
  const [role, setRole] = useState('Todos');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    agentsApi.list()
      .then((items) => { if (active) setAgents(items); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visible = useMemo(() => agents.filter((agent) => {
    const details = DETAILS[agent.codigo];
    if (!details) return false;
    const matchesCategory = category === 'Todos' || details.category === category;
    const matchesRole = role === 'Todos'
      || (agent.roles_permitidos || []).some((allowed) => ROLE_ALIASES[role]?.includes(allowed));
    const matchesCurrentUser = !currentRole
      || (agent.roles_permitidos || []).some((allowed) => ROLE_ALIASES[currentRole]?.includes(allowed));
    return matchesCategory && matchesRole && matchesCurrentUser;
  }), [agents, category, role, currentRole]);

  return (
    <div className="agent-page">
      <div className="mitis-page-head">
        <div><p>Servicios conectados al backend</p><h1>Agentes MITIS</h1></div>
        <div className="agent-filter-row"><select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filtrar por rol"><option value="Todos">Todos los roles</option><option value="admin">Administrador</option><option value="collaborator">Colaborador</option><option value="client">Cliente</option><option value="auditor">Auditor</option></select></div>
      </div>
      <div className="agent-categories" aria-label="Categorías">{CATEGORIES.map((item) => <button type="button" className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Cargando agentes disponibles…</p>}
      {!loading && !error && !agents.length && <p>No hay agentes activos disponibles.</p>}
      {agents.length > 0 && visible.length === 0 && <p>No hay agentes disponibles con esos filtros.</p>}
      <div className="agent-grid">
        {visible.map((agent) => {
          const details = DETAILS[agent.codigo];
          const Icon = details.icon;
          const roles = (agent.roles_permitidos || []).map((item) => ROLE_LABELS[item] || item).filter((label, index, list) => list.indexOf(label) === index);
          return (
            <article className="agent-card" key={agent.codigo}>
              <div className="agent-card__icon"><Icon size={21}/></div>
              <div className="agent-card__badges">              <span className="mitis-status">Conectado</span><span>{details.category}</span></div>
              <h2>{agent.nombre}</h2><p>{agent.proposito}</p>
              <div className="agent-card__role"><small>Roles permitidos</small><span>{roles.join(' · ')}</span></div>
              <button type="button" onClick={() => navigate(details.path)}>Abrir agente <ArrowRight size={16}/></button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

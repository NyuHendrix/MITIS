import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, FileSearch, FileSpreadsheet, FileText, MessageSquareText, ShieldCheck, Sparkles, TrendingUp, Calculator, Image, Search, SlidersHorizontal, PanelTop, Settings2 } from 'lucide-react';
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
  const role = 'Todos';
  const [search, setSearch] = useState('');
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
    const query = search.trim().toLowerCase();
    const matchesSearch = !query
      || agent.nombre?.toLowerCase().includes(query)
      || agent.proposito?.toLowerCase().includes(query);
    const matchesRole = role === 'Todos'
      || (agent.roles_permitidos || []).some((allowed) => ROLE_ALIASES[role]?.includes(allowed));
    const matchesCurrentUser = !currentRole
      || (agent.roles_permitidos || []).some((allowed) => ROLE_ALIASES[currentRole]?.includes(allowed));
    return matchesCategory && matchesSearch && matchesRole && matchesCurrentUser;
  }), [agents, category, role, currentRole, search]);

  return (
    <div className="owner-agent-page">
      <header className="owner-agent-hero">
        <div className="owner-agent-title-mark"><Sparkles size={27} aria-hidden="true" /></div>
        <div className="owner-agent-title">
          <p className="owner-agent-eyebrow">Menú de Agentes</p>
          <h1>Agentes de IA <small>{agents.length} agentes disponibles</small></h1>
        </div>
        <div className="owner-agent-tools">
          <label className="owner-agent-search">
            <Search size={15} aria-hidden="true" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar agentes..." aria-label="Buscar agentes" />
          </label>
          <Link to="/modelos-ia" className="owner-agent-tool" aria-label="Configuración de modelos de IA"><Settings2 size={16} /></Link>
          <button type="button" className="owner-agent-tool" aria-label="Cambiar vista"><PanelTop size={16} /></button>
        </div>
      </header>

      <div className="owner-agent-filters">
        <div className="owner-agent-categories" aria-label="Categorías">
          {CATEGORIES.map((item) => (
            <button type="button" className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
        <button type="button" className="owner-agent-filter-button" aria-label="Más filtros"><SlidersHorizontal size={14} /> Filtros</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Cargando agentes disponibles…</p>}
      {!loading && !error && !agents.length && <p>No hay agentes activos disponibles.</p>}
      {agents.length > 0 && visible.length === 0 && <p className="owner-agent-message">No hay agentes disponibles con esos filtros.</p>}
      <div className="owner-agent-grid">
        {visible.map((agent) => {
          const details = DETAILS[agent.codigo];
          const Icon = details.icon;
          const roles = (agent.roles_permitidos || []).map((item) => ROLE_LABELS[item] || item).filter((label, index, list) => list.indexOf(label) === index);
          return (
            <article className="owner-agent-card" key={agent.codigo}>
              <div className="owner-agent-card__visual"><Icon size={55} strokeWidth={1.35} aria-hidden="true" /></div>
              <div className="owner-agent-card__content">
                <div className="owner-agent-card__status">
                  <span className="owner-agent-pill"><span /> Conectado</span>
                  <span className="owner-agent-category">{details.category}</span>
                </div>
                <h2>{agent.nombre}</h2>
                <p className="owner-agent-card__description">{agent.proposito}</p>
                <div className="owner-agent-card__roles">
                  <small>Roles permitidos</small>
                  <span>{roles.join(' · ')}</span>
                </div>
              </div>
              <button type="button" onClick={() => navigate(details.path)}>Abrir agente <ArrowRight size={15} aria-hidden="true" /></button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

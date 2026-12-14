import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Bot, Calculator, FileSearch, FileText, Image, LockKeyhole,
  MessageSquareText, Search, ShieldCheck, Sparkles, TrendingUp
} from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const AGENT_DETAILS = {
  breidy: { category: 'Asistencia', path: '/breidy', icon: Bot },
  lector_facturas: { category: 'Facturas', path: '/agentes/lector-facturas', icon: FileSearch },
  analista_margenes: { category: 'Análisis', path: '/agentes/analista-margen', icon: TrendingUp },
  analista_reportes: { category: 'Reportes', path: '/agentes/narrador-reportes', icon: FileText },
  chat_documentos: { category: 'Documentos', path: '/agentes/chat-documentos', icon: MessageSquareText },
  generador_multimedia: { category: 'Reportes', path: '/agentes/pulso-sereno', icon: Image },
  pulso_sereno: { category: 'Reportes', path: '/agentes/pulso-sereno', icon: Image },
  asistente_soporte: { category: 'Asistencia', path: '/agentes/asistente-soporte', icon: Sparkles },
  cumplimiento: { category: 'Fiscal', path: '/agentes/cumplimiento', icon: ShieldCheck },
  asistente_contable: { category: 'Análisis', path: '/agentes/asistente-contable', icon: Calculator },
  mapeo_csv: { category: 'Datos', path: '/agentes/mapa-csv', icon: TrendingUp },
  mapa_csv: { category: 'Datos', path: '/agentes/mapa-csv', icon: TrendingUp }
};

const ROLE_LABELS = {
  admin: 'Administrador',
  pyme: 'Cliente',
  vendedor: 'Cliente',
  client: 'Cliente',
  analista: 'Colaborador',
  colaborador: 'Colaborador',
  collaborator: 'Colaborador',
  auditor: 'Auditor'
};

const ROLE_ALIASES = {
  admin: ['admin'],
  pyme: ['pyme', 'client', 'vendedor'],
  client: ['pyme', 'client', 'vendedor'],
  vendedor: ['pyme', 'client', 'vendedor'],
  analista: ['analista', 'colaborador', 'collaborator'],
  colaborador: ['analista', 'colaborador', 'collaborator'],
  collaborator: ['analista', 'colaborador', 'collaborator'],
  auditor: ['auditor']
};

const ROLE_FILTERS = [
  { value: 'client', label: 'Cliente' },
  { value: 'collaborator', label: 'Colaborador' },
  { value: 'auditor', label: 'Auditor' },
  { value: 'admin', label: 'Administrador' }
];

const CATEGORIES = ['Todos', 'Análisis', 'Facturas', 'Documentos', 'Fiscal', 'Reportes', 'Asistencia', 'Datos'];

function agentSupportsRole(agent, role) {
  const aliases = ROLE_ALIASES[role] || [role];
  return (agent.roles_permitidos || []).some((allowed) => aliases.includes(allowed));
}

function allowedRoleLabels(agent) {
  return [...new Set((agent.roles_permitidos || []).map((role) => ROLE_LABELS[role] || role))];
}

export default function OwnerDashboardPage() {
  const navigate = useNavigate();
  const { role: currentRole } = useAuth();
  const [agents, setAgents] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [roleFilter, setRoleFilter] = useState('Todos');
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

  const visibleAgents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return agents.filter((agent) => {
      const details = AGENT_DETAILS[agent.codigo];
      if (!details) return false;
      const matchesSearch = !query
        || `${agent.nombre} ${agent.proposito}`.toLocaleLowerCase().includes(query);
      const matchesCategory = category === 'Todos' || details.category === category;
      const matchesRole = roleFilter === 'Todos' || agentSupportsRole(agent, roleFilter);
      return matchesSearch && matchesCategory && matchesRole;
    });
  }, [agents, search, category, roleFilter]);

  return (
    <div className="agent-page owner-agent-page">
      <header className="owner-agent-hero">
        <div>
          <p className="owner-agent-eyebrow"><span aria-hidden="true" /> INTELIGENCIA Y ASISTENCIA ESPECIALIZADA</p>
          <h1>Centro de agentes</h1>
          <p className="owner-agent-intro">
            Herramientas autónomas entrenadas para tareas operativas específicas de tu negocio,
            con respaldo auditable y trazabilidad serena.
          </p>
        </div>
        <span className="owner-agent-supervision"><span aria-hidden="true" />Ejecución serena · Supervisada</span>
      </header>

      <section className="owner-agent-filters" aria-label="Buscar y filtrar agentes">
        <label className="owner-agent-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar agente por función o tarea..."
            aria-label="Buscar agente por función o tarea"
          />
        </label>
        <div className="owner-agent-role-filters" aria-label="Filtrar por rol">
          <button
            type="button"
            className={roleFilter === 'Todos' ? 'active' : ''}
            onClick={() => setRoleFilter('Todos')}
          >
            Todos ({agents.length})
          </button>
          {ROLE_FILTERS.map((item) => (
            <button
              type="button"
              className={roleFilter === item.value ? 'active' : ''}
              key={item.value}
              onClick={() => setRoleFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <nav className="owner-agent-categories" aria-label="Categorías de agentes">
        {CATEGORIES.map((item) => (
          <button
            type="button"
            className={category === item ? 'active' : ''}
            key={item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      {error && <p className="owner-agent-message" role="alert">No se pudieron cargar los agentes: {error}</p>}
      {loading && <p className="owner-agent-message" role="status">Cargando agentes disponibles…</p>}
      {!loading && !error && !agents.length && (
        <p className="owner-agent-message" role="status">No hay agentes activos disponibles.</p>
      )}
      {!loading && !error && agents.length > 0 && visibleAgents.length === 0 && (
        <p className="owner-agent-message" role="status">No hay agentes disponibles con esos filtros.</p>
      )}

      <section className="owner-agent-grid" aria-label="Agentes disponibles">
        {visibleAgents.map((agent) => {
          const details = AGENT_DETAILS[agent.codigo];
          const Icon = details.icon;
          const isAvailable = !currentRole || agentSupportsRole(agent, currentRole);
          const roles = allowedRoleLabels(agent);
          return (
            <article
              className={`owner-agent-card${isAvailable ? '' : ' is-restricted'}${agent.codigo === 'breidy' ? ' is-featured' : ''}`}
              key={agent.codigo}
            >
              <div className="owner-agent-card__status">
                <span className="owner-agent-card__icon"><Icon size={22} aria-hidden="true" /></span>
                <span className={isAvailable ? 'owner-agent-pill' : 'owner-agent-pill restricted'}>
                  <span aria-hidden="true" />{isAvailable ? 'Listo' : 'Disponible para otros roles'}
                </span>
              </div>
              <h2>{agent.nombre}</h2>
              <p className="owner-agent-card__description">{agent.proposito}</p>
              {!isAvailable && (
                <p className="owner-agent-card__notice"><LockKeyhole size={14} aria-hidden="true" />Requiere otro rol</p>
              )}
              <div className="owner-agent-card__roles" aria-label="Roles permitidos">
                {roles.map((role) => <span key={role}>{role}</span>)}
              </div>
              {isAvailable ? (
                <button type="button" onClick={() => navigate(details.path)}>
                  {agent.codigo === 'breidy' ? 'Abrir asistente' : 'Abrir agente'} <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" disabled>
                  <LockKeyhole size={15} aria-hidden="true" />No disponible para este rol
                </button>
              )}
            </article>
          );
        })}
      </section>

      <aside className="owner-agent-assurance">
        <span className="owner-agent-assurance__icon"><Sparkles size={25} aria-hidden="true" /></span>
        <div>
          <strong>Paz operativa en cada ejecución</strong>
          <p>Cada agente opera con mínima intervención, registros auditables y sin tomar decisiones financieras irreversibles sin tu confirmación expresa.</p>
        </div>
        <span className="owner-agent-assurance__proof"><ShieldCheck size={17} aria-hidden="true" />Trazabilidad criptográfica activa</span>
      </aside>
    </div>
  );
}

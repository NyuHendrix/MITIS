import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';

const ROLE_LABELS = {
  admin: 'Administrador',
  analista: 'Colaborador',
  collaborator: 'Colaborador',
  vendedor: 'Cliente',
  client: 'Cliente',
  auditor: 'Auditor'
};

export default function AgentsAdminPage() {
  const [agents, setAgents] = useState([]);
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

  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Gobernanza de agentes activos</p><h1>Agentes y accesos</h1></div></div>
      <section className="mitis-card">
        <h2>Matriz agente × rol</h2>
        <p className="mitis-card__sub">La lista refleja agentes activos registrados en el backend.</p>
        {error && <p role="alert">{error}</p>}
        {loading && <p>Cargando agentes…</p>}
        {!loading && !agents.length && !error && <p>No hay agentes activos registrados.</p>}
        <table className="mitis-table"><thead><tr><th>Agente</th><th>Roles permitidos</th><th>Estado</th></tr></thead>
          <tbody>{agents.map((agent) => <tr key={agent.codigo}><td><strong>{agent.nombre}</strong></td><td>{agent.roles_permitidos.map((role) => ROLE_LABELS[role] || role).filter((label, index, list) => list.indexOf(label) === index).join(' · ')}</td><td><span className="mitis-status">Operativo</span></td></tr>)}</tbody>
        </table>
      </section>
      <div className="mitis-breidy-recommend" style={{marginTop:14}}><img src="/src/img/approved.jpeg" alt="Matriz activa"/><div><strong><ShieldCheck size={15}/> Accesos de ejecución aplicados por el backend</strong><p>La autorización se valida para cada ejecución; la matriz no concede permisos por sí sola.</p></div></div>
    </div>
  );
}

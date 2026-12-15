import { useCallback, useEffect, useState } from 'react';
import { Eye, ShieldCheck } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { formatDateTime } from '../../utils/formatters.js';

const RESULT_LABELS = {
  correcto: 'Completado',
  error: 'Error',
  rechazado: 'Rechazado'
};

export default function AgentExecutionsPage() {
  const [executions, setExecutions] = useState([]);
  const [resultFilter, setResultFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      if (resultFilter) params.resultado = resultFilter;
      const rows = await agentsApi.allExecutions(params);
      setExecutions(Array.isArray(rows) ? rows : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [resultFilter]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="gov-page">
      <div className="mitis-page-head">
        <div><p>Solo lectura</p><h1>Ejecuciones de agentes</h1></div>
        <div className="agent-filter-row">
          <select value={resultFilter} onChange={(event) => setResultFilter(event.target.value)} aria-label="Filtrar por resultado">
            <option value="">Todos los resultados</option>
            <option value="correcto">Completado</option>
            <option value="error">Error</option>
            <option value="rechazado">Rechazado</option>
          </select>
        </div>
      </div>
      <section className="mitis-card">
        <h2>Actividad de agentes</h2>
        <p className="mitis-card__sub">Ejecuciones verificadas registradas en la bitácora de tu organización</p>
        {loading && <p>Cargando ejecuciones…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && executions.length === 0 && <p>No hay ejecuciones de agentes registradas.</p>}
        {executions.length > 0 && (
          <div className="gov-event-list">
            {executions.map((item) => {
              const agentName = item.agente_nombre || item.agente;
              const selected = selectedId === item.id;
              return (
                <div className="gov-event" key={item.id}>
                  <span className="gov-event-avatar"><ShieldCheck size={15}/></span>
                  <div>
                    <strong>{agentName}</strong>
                    <small>{item.entrada_resumen}{item.salida_resumen ? ` · ${item.salida_resumen}` : ''}</small>
                    {selected && (
                      <code>
                        {item.agente} · {item.duracion_ms == null ? 'sin duración' : `${item.duracion_ms} ms`} · {formatDateTime(item.fecha)}
                      </code>
                    )}
                  </div>
                  <div className="gov-event-result">
                    <span className="mitis-status">{RESULT_LABELS[item.resultado] || item.resultado}</span>
                    <small>{formatDateTime(item.fecha)}</small>
                  </div>
                  <button
                    type="button"
                    aria-label={`Inspeccionar ${agentName}`}
                    onClick={() => setSelectedId(selected ? null : item.id)}
                  >
                    <Eye size={14}/>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

/** @module src/pages/breidy/BreidyHistoryPage @responsibility Historial de consultas. @requirements RF-10, RF-11 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, History } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { formatDateTime } from '../../utils/formatters.js';

const RESULT_LABELS = {
  correcto: 'Completado',
  error: 'Error',
  rechazado: 'Rechazado'
};

export default function BreidyHistoryPage() {
  const [executions, setExecutions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await agentsApi.executions('breidy', { limit: 50 });
      setExecutions(Array.isArray(rows) ? rows : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="gov-page">
      <div className="mitis-page-head">
        <div><p>Bitácora de consultas verificables</p><h1>Historial de Breidy</h1></div>
        <Link className="mitis-button secondary" to="/breidy"><ArrowLeft size={15}/>Volver a Breidy</Link>
      </div>
      <section className="mitis-card">
        <h2><History size={18}/> Consultas recientes</h2>
        <p className="mitis-card__sub">Se registra el agente, la acción, el resultado y la duración; no se guarda el texto completo de la pregunta.</p>
        {loading && <p>Cargando historial…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && executions.length === 0 && <p>Breidy aún no registra consultas en tu organización.</p>}
        {executions.length > 0 && (
          <table className="mitis-table">
            <thead>
              <tr><th>Fecha</th><th>Acción</th><th>Resultado</th><th>Duración</th></tr>
            </thead>
            <tbody>
              {executions.map((item) => (
                <tr key={item.id}>
                  <td>{formatDateTime(item.fecha)}</td>
                  <td>{item.entrada_resumen}</td>
                  <td><span className="mitis-status">{RESULT_LABELS[item.resultado] || item.resultado}</span></td>
                  <td>{item.duracion_ms == null ? '—' : `${item.duracion_ms} ms`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

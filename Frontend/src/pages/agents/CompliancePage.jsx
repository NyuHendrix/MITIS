import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function CompliancePage() {
  const [filter, setFilter] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const consult = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await agentsApi.run('cumplimiento', { finalidad: filter.trim() }, 'consultar_estado'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Consulta de solo lectura en tu organización</p><h1>Asistente de cumplimiento</h1></div></div>
      <article className="mitis-card">
        <h2><ShieldCheck size={18}/> Estado de consentimientos</h2>
        <p className="mitis-card__sub">Los resultados provienen del registro de consentimientos; no representan una auditoría legal.</p>
        <form className="agent-period-form" onSubmit={consult}>
          <label>Finalidad<input className="mitis-input" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Ej. comunicaciones comerciales" required /></label>
          <button className="mitis-button primary" type="submit" disabled={busy}>{busy ? 'Consultando…' : 'Consultar estado'}</button>
        </form>
      </article>
      {result && <section className="mitis-card">
        <h2>Registros encontrados: {result.consentimientos?.length || 0}</h2>
        {(result.consentimientos || []).length === 0 ? <p>No hay consentimientos registrados para esa finalidad.</p> : (
          <table className="mitis-table"><thead><tr><th>Tipo</th><th>Otorgado</th><th>Otorgamiento</th><th>Revocación</th><th>Versión</th><th>Anonimizado</th></tr></thead>
            <tbody>{result.consentimientos.map((record, index) => <tr key={`${record.fecha_otorgamiento}-${index}`}><td>{record.tipo || '—'}</td><td>{record.otorgado ? 'Sí' : 'No'}</td><td>{record.fecha_otorgamiento || '—'}</td><td>{record.fecha_revocacion || '—'}</td><td>{record.version_terminos || '—'}</td><td>{record.anonimizado ? 'Sí' : 'No'}</td></tr>)}</tbody>
          </table>
        )}
      </section>}
      {!result && !error && !busy && <p>Indica la finalidad para consultar el historial asociado a tu organización.</p>}
      {error && <AgentRunResult error={error} title="No se pudo consultar" />}
      {result?.ia?.respuesta && <AgentRunResult result={result} title="Resumen de Kimi" />}
      {result?.ia?.estado === 'no_configurada' && <AgentRunResult result={result} title="Estado de Kimi" />}
    </div>
  );
}

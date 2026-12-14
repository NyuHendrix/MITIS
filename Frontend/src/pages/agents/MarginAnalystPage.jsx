import { useState } from 'react';
import { agentsApi } from '../../api/agents.api.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function MarginAnalystPage() {
  const [period, setPeriod] = useState(currentMonthRange);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (field) => (event) => setPeriod((current) => ({ ...current, [field]: event.target.value }));
  const analyze = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await agentsApi.run('analista_margenes', period, 'analizar'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Análisis basado en ventas registradas</p><h1>Analista de márgenes</h1></div></div>
      <form className="mitis-card agent-period-form" onSubmit={analyze}>
        <label>Desde<input className="mitis-input" type="date" value={period.desde} onChange={update('desde')} required /></label>
        <label>Hasta<input className="mitis-input" type="date" value={period.hasta} onChange={update('hasta')} required /></label>
        <button className="mitis-button primary" type="submit" disabled={busy}>{busy ? 'Calculando…' : 'Calcular márgenes'}</button>
      </form>
      {result?.productos && (
        <section className="mitis-card">
          <h2>Margen por producto</h2>
          <p className="mitis-card__sub">{result.periodo.desde} – {result.periodo.hasta}</p>
          <table className="mitis-table"><thead><tr><th>Producto</th><th>Ventas</th><th>Margen</th><th>Margen %</th></tr></thead>
            <tbody>{result.productos.map((row) => <tr key={row.producto_id || row.producto}><td><strong>{row.producto || 'Sin producto'}</strong></td><td>{row.ventas}</td><td>{row.margen_bruto ?? 'No disponible'}</td><td>{row.margen_porcentual == null ? 'No disponible' : `${row.margen_porcentual}%`}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {!result?.productos && !error && !busy && <p>Selecciona un periodo para consultar los márgenes registrados.</p>}
      <AgentRunResult result={result} error={error} title="Análisis" />
    </div>
  );
}

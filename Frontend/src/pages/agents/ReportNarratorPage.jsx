import { useState } from 'react';
import { Download } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function ReportNarratorPage() {
  const [period, setPeriod] = useState(currentMonthRange);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (field) => (event) => setPeriod((current) => ({ ...current, [field]: event.target.value }));

  const generate = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await agentsApi.run('analista_reportes', period, 'resumen'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const file = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-${period.desde}-${period.hasta}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Resumen calculado desde ventas</p><h1>Narrador de reportes</h1></div></div>
      <form className="mitis-card agent-period-form" onSubmit={generate}>
        <label>Desde<input className="mitis-input" type="date" value={period.desde} onChange={update('desde')} required /></label>
        <label>Hasta<input className="mitis-input" type="date" value={period.hasta} onChange={update('hasta')} required /></label>
        <button className="mitis-button primary" type="submit" disabled={busy}>{busy ? 'Generando…' : 'Generar resumen'}</button>
      </form>
      {result && <section className="mitis-card">
        <div className="mitis-page-head"><div><h2>Resumen de ventas</h2><p>{result.periodo.desde} – {result.periodo.hasta}</p></div><button className="mitis-button secondary" type="button" onClick={download}><Download size={15}/>Descargar JSON</button></div>
        <p>{result.ia?.respuesta || `Ingresos registrados: ${result.totales?.ingresos ?? 0}.`}</p>
        <table className="mitis-table"><thead><tr><th>Producto</th><th>Canal</th><th>Ventas</th><th>Ingresos</th><th>Margen bruto</th></tr></thead>
          <tbody>{(result.desglose || []).map((row, index) => <tr key={`${row.producto}-${row.canal}-${index}`}><td>{row.producto || 'Sin producto'}</td><td>{row.canal || 'Sin canal'}</td><td>{row.cantidad_ventas}</td><td>{row.ingresos}</td><td>{row.margen_bruto ?? 'Incompleto'}</td></tr>)}</tbody>
        </table>
      </section>}
      {!result && !error && !busy && <p>Elige fechas para generar un resumen; el resultado se puede descargar como JSON.</p>}
      {error && <AgentRunResult error={error} title="No se pudo generar el reporte" />}
      {result?.ia?.estado === 'no_configurada' && <AgentRunResult result={result} title="Estado de Kimi" />}
      {result?.ia?.estado === 'no_configurada' && <AgentRunResult result={result} title="Estado de Kimi" />}
    </div>
  );
}

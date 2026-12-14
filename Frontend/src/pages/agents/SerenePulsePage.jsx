import { useState } from 'react';
import { agentsApi } from '../../api/agents.api.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function SerenePulsePage() {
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
      setResult(await agentsApi.run('generador_multimedia', period, 'generar_resumen'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Indicadores desde ventas registradas</p><h1>Pulso sereno</h1></div></div>
      <form className="mitis-card agent-period-form" onSubmit={generate}>
        <label>Desde<input className="mitis-input" type="date" value={period.desde} onChange={update('desde')} required /></label>
        <label>Hasta<input className="mitis-input" type="date" value={period.hasta} onChange={update('hasta')} required /></label>
        <button className="mitis-button primary" type="submit" disabled={busy}>{busy ? 'Calculando…' : 'Consultar indicadores'}</button>
      </form>
      {result && <section className="mitis-card">
        <h2>{result.titulo}</h2>
        <p>{result.ia?.respuesta || result.formato}</p>
        <pre>{JSON.stringify({ periodo: result.periodo, indicadores: result.indicadores, series: result.series }, null, 2)}</pre>
      </section>}
      {!result && !error && !busy && <p>Selecciona un periodo para construir el resumen visual con datos reales.</p>}
      {error && <AgentRunResult error={error} title="No se pudo consultar" />}
      {result?.ia?.estado === 'no_configurada' && <AgentRunResult result={result} title="Estado de Kimi" />}
    </div>
  );
}

import { useState } from 'react';
import { agentsApi } from '../../api/agents.api.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function AccountingAssistantPage() {
  const [period, setPeriod] = useState(currentMonthRange);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (field) => (event) => setPeriod((current) => ({ ...current, [field]: event.target.value }));

  const prepare = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await agentsApi.run('asistente_contable', period, 'cierre_preliminar'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Borrador informativo; requiere revisión profesional</p><h1>Asistente contable</h1></div></div>
      <form className="mitis-card agent-period-form" onSubmit={prepare}>
        <label>Desde<input className="mitis-input" type="date" value={period.desde} onChange={update('desde')} required /></label>
        <label>Hasta<input className="mitis-input" type="date" value={period.hasta} onChange={update('hasta')} required /></label>
        <button className="mitis-button primary" type="submit" disabled={busy}>{busy ? 'Preparando…' : 'Preparar borrador'}</button>
      </form>
      {result && <section className="mitis-card">
        <h2>Borrador del periodo {result.periodo?.desde} – {result.periodo?.hasta}</h2>
        <p>{result.ia?.respuesta || result.aviso}</p>
        {result.datos && <dl className="accounting-summary">
          <dt>Ventas registradas</dt><dd>{result.datos.cantidad_ventas}</dd>
          <dt>Ingresos registrados</dt><dd>{result.datos.ingresos_registrados}</dd>
          <dt>Costo directo conocido</dt><dd>{result.datos.costo_directo_conocido}</dd>
          <dt>Margen bruto conocido</dt><dd>{result.datos.margen_bruto_conocido}</dd>
          <dt>Ventas sin costo</dt><dd>{result.datos.ventas_sin_costo}</dd>
        </dl>}
        {result.limitaciones && <ul>{result.limitaciones.map((item) => <li key={item}>{item}</li>)}</ul>}
      </section>}
      {!result && !error && !busy && <p>Elige un periodo para preparar el borrador contable.</p>}
      {error && <AgentRunResult error={error} title="No se pudo preparar el borrador" />}
      {result?.ia?.estado === 'no_configurada' && <AgentRunResult result={result} title="Estado de Kimi" />}
    </div>
  );
}

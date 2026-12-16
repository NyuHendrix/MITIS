import { useCallback, useEffect, useState } from 'react';
import { agentsApi } from '../../api/agents.api.js';
import httpClient from '../../api/httpClient.js';
import { currentMonthRange } from '../../utils/agentDateRange.js';
import { formatCRC } from '../../utils/formatters.js';
import AgentRunResult from './AgentRunResult.jsx';

export default function MarginAnalystPage() {
  const [period, setPeriod] = useState(currentMonthRange);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [autoResult, setAutoResult] = useState(null);
  const [costInputs, setCostInputs] = useState({});
  const [savingCosts, setSavingCosts] = useState(false);

  const runAutoCheck = useCallback(async () => {
    try {
      const data = await httpClient.post('/ventas/autocompletar-costos');
      setAutoResult(data);
    } catch {
      // Silencioso si no hay permisos o falla la carga inicial
    }
  }, []);

  useEffect(() => { runAutoCheck(); }, [runAutoCheck]);

  const savePendingCosts = async (event) => {
    event.preventDefault();
    const costos = Object.entries(costInputs)
      .filter(([, val]) => val !== '' && Number(val) >= 0)
      .map(([producto_id, val]) => ({ producto_id, costo_unitario: Number(val) }));
    if (!costos.length) return;
    setSavingCosts(true);
    setError('');
    try {
      const res = await httpClient.post('/ventas/asignar-costos', { costos });
      setCostInputs({});
      const refreshed = await httpClient.post('/ventas/autocompletar-costos');
      setAutoResult({
        actualizadas: (res?.actualizadas || 0) + (refreshed?.actualizadas || 0),
        pendientes: refreshed?.pendientes || []
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingCosts(false);
    }
  };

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
      {autoResult?.actualizadas > 0 && (
        <p className="mitis-dashboard-message" role="status">
          Se completaron automáticamente los costos de <strong>{autoResult.actualizadas}</strong> ventas usando el catálogo e historial.
        </p>
      )}
      {autoResult?.pendientes?.length > 0 && (
        <section className="mitis-card" style={{ marginBottom: '1.25rem' }}>
          <h2>Productos con costos pendientes ({autoResult.pendientes.length})</h2>
          <p className="mitis-card__sub">Ingresa el costo unitario una sola vez por producto para aplicarlo a todas sus ventas pendientes.</p>
          <form onSubmit={savePendingCosts}>
            <table className="mitis-table">
              <thead><tr><th>Producto</th><th>Ventas pendientes</th><th>Precio promedio</th><th>Costo unitario</th></tr></thead>
              <tbody>
                {autoResult.pendientes.map((item) => (
                  <tr key={item.producto_id}>
                    <td><strong>{item.nombre}</strong></td>
                    <td>{item.ventas_pendientes}</td>
                    <td>{item.precio_promedio != null ? formatCRC(Number(item.precio_promedio)) : '—'}</td>
                    <td>
                      <input
                        className="mitis-input"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={costInputs[item.producto_id] ?? ''}
                        onChange={(e) => setCostInputs((prev) => ({ ...prev, [item.producto_id]: e.target.value }))}
                        style={{ maxWidth: '140px' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="mitis-button primary" type="submit" disabled={savingCosts}>
                {savingCosts ? 'Guardando…' : 'Guardar costos y aplicar a ventas'}
              </button>
            </div>
          </form>
        </section>
      )}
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

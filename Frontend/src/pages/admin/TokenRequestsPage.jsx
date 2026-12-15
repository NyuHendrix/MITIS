import { useCallback, useEffect, useState } from 'react';
import { Check, CircleAlert, LoaderCircle, X } from 'lucide-react';
import { adminApi } from '../../api/admin.api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const PROVIDER_NAMES = { anthropic: 'Claude (Anthropic)', openai: 'OpenAI', gemini: 'Gemini' };

function formatTokens(value) {
  return new Intl.NumberFormat('es').format(value || 0);
}

export default function TokenRequestsPage() {
  const { user } = useAuth();
  const isMaster = user?.role === 'admin_maestro';
  const [requests, setRequests] = useState([]);
  const [amounts, setAmounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRequests = useCallback(async () => {
    setError('');
    try {
      setRequests(await adminApi.tokenRequests.list());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  async function review(item, decision) {
    const tokensAprobados = Number(amounts[item.id] || item.tokens_solicitados);
    setSavingId(item.id);
    setError('');
    setNotice('');
    try {
      await adminApi.tokenRequests.review(item.id, {
        decision,
        ...(decision === 'approve' && { tokensAprobados }),
      });
      setNotice(decision === 'approve' ? 'Se aprobó la capacidad extra solicitada.' : 'Se rechazó la solicitud.');
      await loadRequests();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <div className="mitis-page">
      <header className="mitis-page-head">
        <div><p>Consumo de IA</p><h1>Solicitudes de tokens extra</h1></div>
      </header>
      <p className="mitis-card__sub">Las aprobaciones agregan capacidad al mes calendario actual. Esta revisión no ejecuta cobros.</p>
      {error && <div className="mitis-card model-access-alert is-error" role="alert"><CircleAlert size={16} />{error}</div>}
      {notice && <p className="model-access-alert is-success" role="status"><Check size={16} />{notice}</p>}
      {!isMaster && <p className="model-access-alert is-warning" role="status">Solo el administrador maestro puede aprobar o rechazar solicitudes.</p>}
      {loading && <p role="status"><LoaderCircle className="model-access-spin" size={16} /> Cargando solicitudes…</p>}
      {!loading && !error && !requests.length && <section className="mitis-card" role="status">No hay solicitudes de tokens.</section>}
      <section className="token-request-list" aria-label="Solicitudes registradas">
        {requests.map((item) => (
          <article className="mitis-card token-request-card" key={item.id}>
            <div className="token-request-heading">
              <div><strong>{item.organizacion}</strong><small>{item.email} · {PROVIDER_NAMES[item.proveedor] || item.proveedor}</small></div>
              <span className={`token-request-status is-${item.estado}`}>{item.estado}</span>
            </div>
            <p><strong>{formatTokens(item.tokens_solicitados)} tokens</strong> solicitados · {item.motivo}</p>
            {item.estado === 'pendiente' && isMaster && (
              <div className="token-request-actions">
                <label><span>Tokens a aprobar</span><input type="number" min="1" max={item.tokens_solicitados} step="1" value={amounts[item.id] ?? item.tokens_solicitados} onChange={(event) => setAmounts((current) => ({ ...current, [item.id]: event.target.value }))} /></label>
                <button type="button" disabled={savingId === item.id || Number(amounts[item.id] ?? item.tokens_solicitados) < 1} onClick={() => review(item, 'approve')}><Check size={15} />{savingId === item.id ? 'Guardando…' : 'Aprobar'}</button>
                <button type="button" className="is-secondary" disabled={savingId === item.id} onClick={() => review(item, 'reject')}><X size={15} />Rechazar</button>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

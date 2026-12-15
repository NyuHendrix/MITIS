import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, CircleAlert, LoaderCircle, LockKeyhole, Sparkles } from 'lucide-react';
import { agentsApi } from '../../api/agents.api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const PROVIDER_NAMES = {
  anthropic: 'Claude (Anthropic)',
  openai: 'OpenAI',
  gemini: 'Gemini',
};
const PLAN_NAMES = {
  esencial: 'Esencial',
  profesional: 'Profesional',
  empresa: 'Empresa',
};

function formatTokens(value) {
  return new Intl.NumberFormat('es').format(value || 0);
}

export default function ModelAccessPage() {
  const { role } = useAuth();
  const canManage = ['admin_maestro', 'admin', 'pyme', 'client'].includes(role);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingProvider, setSavingProvider] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [request, setRequest] = useState({ proveedor: '', tokens: '', motivo: '' });
  const [requesting, setRequesting] = useState(false);

  const includedProviders = useMemo(
    () => usage?.proveedores?.filter((item) => item.incluido) || [],
    [usage]
  );

  const loadUsage = useCallback(async () => {
    setError('');
    try {
      setUsage(await agentsApi.usage());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsage(); }, [loadUsage]);

  async function updateProvider(provider, settings) {
    setSavingProvider(provider);
    setError('');
    setMessage('');
    try {
      setUsage(await agentsApi.updateModel(provider, settings));
      setMessage('La configuración de modelos se guardó.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProvider('');
    }
  }

  async function submitRequest(event) {
    event.preventDefault();
    setRequesting(true);
    setError('');
    setMessage('');
    try {
      await agentsApi.requestTokens({
        proveedor: request.proveedor,
        tokens: Number(request.tokens),
        motivo: request.motivo.trim(),
      });
      setRequest({ proveedor: '', tokens: '', motivo: '' });
      setMessage('La solicitud quedó registrada para revisión del administrador.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRequesting(false);
    }
  }

  if (loading) {
    return <div className="model-access-state" role="status"><LoaderCircle className="model-access-spin" size={18} /> Cargando consumo y permisos…</div>;
  }

  return (
    <div className="model-access-page">
      <header className="model-access-header">
        <div>
          <Link className="model-access-back" to="/agentes"><ArrowLeft size={15} /> Volver a agentes</Link>
          <p className="owner-agent-eyebrow">Plan y consumo</p>
          <h1>Modelos de IA</h1>
          <p>Consulta los límites mensuales y administra el acceso de tu organización.</p>
        </div>
        <div className="model-access-plan"><Sparkles size={17} />{usage?.plan ? PLAN_NAMES[usage.plan.codigo] || usage.plan.nombre : 'Plan pendiente'}</div>
      </header>

      {error && <p className="model-access-alert is-error" role="alert"><CircleAlert size={16} />{error}</p>}
      {message && <p className="model-access-alert is-success" role="status"><Check size={16} />{message}</p>}
      {!usage?.plan && <p className="model-access-alert is-warning" role="status">Aún no hay un plan asignado a esta organización. Un administrador debe revisar la cuenta antes de habilitar modelos.</p>}

      <section className="model-access-grid" aria-label="Consumo mensual de modelos">
        {usage?.proveedores?.map((item) => {
          const isSaving = savingProvider === item.proveedor;
          const warning = item.porcentajeConsumido >= 80;
          return (
            <article className={`model-access-card${!item.incluido ? ' is-unavailable' : ''}`} key={item.proveedor}>
              <div className="model-access-card__head">
                <div><span className="model-access-provider">{PROVIDER_NAMES[item.proveedor] || item.proveedor}</span>
                  <small>{item.incluido ? `${formatTokens(item.limiteMensual)} tokens/mes` : 'No incluido en el plan'}</small>
                </div>
                {item.incluido
                  ? <span className={`model-access-badge${item.activo ? ' is-on' : ''}`}>{item.configurado ? (item.activo ? 'Activo' : 'Desactivado') : 'No conectado'}</span>
                  : <LockKeyhole size={17} aria-label="No incluido" />}
              </div>
              {item.incluido ? (
                <>
                  <div className="model-access-usage">
                    <strong>{formatTokens(item.tokensUtilizados)}</strong><span> utilizados de {formatTokens(item.limiteTotal)}</span>
                  </div>
                  <div className="model-access-progress" role="progressbar" aria-label={`Consumo de ${PROVIDER_NAMES[item.proveedor]}`} aria-valuenow={item.porcentajeConsumido} aria-valuemin="0" aria-valuemax="100">
                    <span className={warning ? 'is-warning' : ''} style={{ width: `${item.porcentajeConsumido}%` }} />
                  </div>
                  <small className={warning ? 'model-access-warning' : 'model-access-remaining'}>
                    {warning ? `${item.porcentajeConsumido}% consumido; el límite bloquea nuevas solicitudes al agotarse.` : `${formatTokens(item.tokensDisponibles)} tokens disponibles este mes.`}
                  </small>
                  {item.tokensExtra > 0 && <small className="model-access-extra">Capacidad extra aprobada: {formatTokens(item.tokensExtra)} tokens.</small>}
                  <div className="model-access-actions">
                    {canManage && (
                      <button type="button" disabled={isSaving || (!item.activo && !item.configurado)} onClick={() => updateProvider(item.proveedor, { activo: !item.activo })}>
                        {isSaving ? 'Guardando…' : item.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    )}
                    {canManage && item.activo && (
                      <button type="button" className="is-secondary" disabled={isSaving || item.seleccionado || !item.configurado} onClick={() => updateProvider(item.proveedor, { seleccionado: true })}>
                        {item.seleccionado ? 'Modelo preferido' : 'Usar este modelo'}
                      </button>
                    )}
                  </div>
                  {!item.configurado && <small className="model-access-warning">La clave de este proveedor debe configurarse en el servidor antes de usarlo.</small>}
                </>
              ) : <p className="model-access-unavailable">Solicita al administrador que revise las opciones del plan.</p>}
            </article>
          );
        })}
      </section>

      {includedProviders.length > 0 && (
        <section className="model-access-request">
          <div>
            <p className="owner-agent-eyebrow">Capacidad adicional</p>
            <h2>Solicitar tokens extra</h2>
            <p>La solicitud se envía al administrador maestro. Los tokens solo se habilitan tras su aprobación; esta pantalla no realiza cobros.</p>
          </div>
          <form onSubmit={submitRequest}>
            <label><span>Proveedor</span>
              <select required value={request.proveedor} onChange={(event) => setRequest({ ...request, proveedor: event.target.value })}>
                <option value="">Selecciona un modelo</option>
                {includedProviders.map((item) => <option key={item.proveedor} value={item.proveedor}>{PROVIDER_NAMES[item.proveedor]}</option>)}
              </select>
            </label>
            <label><span>Tokens solicitados</span><input required type="number" min="1" max="5000000" step="1" value={request.tokens} onChange={(event) => setRequest({ ...request, tokens: event.target.value })} /></label>
            <label className="model-access-reason"><span>Motivo</span><textarea required minLength="10" maxLength="500" value={request.motivo} onChange={(event) => setRequest({ ...request, motivo: event.target.value })} /></label>
            <button type="submit" disabled={requesting || !request.proveedor || !request.tokens || request.motivo.trim().length < 10}>{requesting ? 'Enviando…' : 'Enviar solicitud'}</button>
          </form>
        </section>
      )}
    </div>
  );
}

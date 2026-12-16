import { useState } from 'react';
import { agentsApi } from '../../api/agents.api.js';

export default function AgentRunResult({ result, error, title = 'Resultado', showDetails = true }) {
  const [copied, setCopied] = useState(false);
  const [chainedResult, setChainedResult] = useState(null);
  const [chainedError, setChainedError] = useState('');
  const [chaining, setChaining] = useState('');

  if (!result && !error) return null;

  const handleCopy = async () => {
    const text = result?.ia?.respuesta || JSON.stringify(result, null, 2);
    try {
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  };

  const handleHandoff = async (step) => {
    setChaining(step.agente);
    setChainedError('');
    try {
      const next = await agentsApi.run(step.agente, step.parametros || {}, step.accion);
      setChainedResult({ title: `${step.nombre} (${step.accion})`, data: next });
    } catch (err) {
      setChainedError(err?.message || 'No se pudo ejecutar el agente conectado.');
    } finally {
      setChaining('');
    }
  };

  return (
    <article className="mitis-card agent-run-result" aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <h2>{title}</h2>
        {result && (
          <button type="button" className="mitis-btn mitis-btn--ghost" onClick={handleCopy}>
            {copied ? 'Copiado' : 'Copiar respuesta'}
          </button>
        )}
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          {result.ia?.respuesta && <p>{result.ia.respuesta}</p>}
          {result.ia?.estado === 'no_configurada' && (
            <p role="status">Kimi no está configurado. Se muestran los resultados deterministas disponibles.</p>
          )}
          {result.ia?.estado === 'consentimiento_requerido' && (
            <p role="status">Autoriza “Análisis con Breidy IA” en el Centro de privacidad para que Kimi redacte la respuesta. Los resultados deterministas siguen disponibles.</p>
          )}
          {Array.isArray(result.siguientes_pasos) && result.siguientes_pasos.length > 0 && (
            <section aria-label="Continuar con otro agente" style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle, #e2e8f0)' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Continuar flujo con otro agente</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {result.siguientes_pasos.map((step) => (
                  <button
                    key={`${step.agente}-${step.accion}`}
                    type="button"
                    className="mitis-btn mitis-btn--secondary"
                    disabled={Boolean(chaining)}
                    title={step.descripcion}
                    onClick={() => handleHandoff(step)}
                  >
                    {chaining === step.agente ? `Ejecutando ${step.nombre}…` : `${step.nombre}: ${step.descripcion}`}
                  </button>
                ))}
              </div>
              {chainedError && <p role="alert" style={{ marginTop: '0.5rem' }}>{chainedError}</p>}
              {chainedResult && (
                <div style={{ marginTop: '0.75rem' }}>
                  <AgentRunResult result={chainedResult.data} title={chainedResult.title} showDetails={showDetails} />
                </div>
              )}
            </section>
          )}
          {showDetails && <details>
            <summary>Ver datos y validaciones</summary>
            <pre>{JSON.stringify(Object.fromEntries(
              Object.entries(result).filter(([key]) => key !== 'ia' && key !== 'siguientes_pasos')
            ), null, 2)}</pre>
          </details>}
        </>
      )}
    </article>
  );
}

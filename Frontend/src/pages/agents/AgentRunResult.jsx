export default function AgentRunResult({ result, error, title = 'Resultado', showDetails = true }) {
  if (!result && !error) return null;

  return (
    <article className="mitis-card agent-run-result" aria-live="polite">
      <h2>{title}</h2>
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
          {showDetails && <details>
            <summary>Ver datos y validaciones</summary>
            <pre>{JSON.stringify(Object.fromEntries(
              Object.entries(result).filter(([key]) => key !== 'ia')
            ), null, 2)}</pre>
          </details>}
        </>
      )}
    </article>
  );
}

export default function IntegrationLogsPage() {
  return <div className="gov-page"><div className="mitis-page-head"><div><p>Solo lectura</p><h1>Bitácoras de integraciones</h1></div></div><section className="mitis-card"><h2>BCCR · Hacienda</h2>{[['BCCR','Sincronización diaria','06:00','Completado'],['Hacienda ATV','Validación de comprobantes','08:42','Completado']].map(([system,action,time,status])=><div className="mitis-flow" key={system}><div><strong>{system}</strong><small>{action} · {time}</small></div><span className="mitis-status">{status}</span></div>)}</section></div>;
}

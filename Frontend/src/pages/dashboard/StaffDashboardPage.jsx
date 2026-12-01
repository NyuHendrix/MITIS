import { Upload } from 'lucide-react';

export default function StaffDashboardPage() {
  return (
    <div>
      <div className="mitis-page-head"><div><p>Buen día, equipo</p><h1>Buen día, Sofía</h1></div></div>
      <section className="mitis-kpi-grid">
        {[['Ventas cargadas','₡450.000,00','Hoy'],['Comprobantes','284','Listos'],['Archivos pendientes','3','En curso…'],['Última carga','08:42','Completado']].map(([l,v,d]) => <article className="mitis-kpi" key={l}><div className="mitis-kpi__head"><span>{l}</span></div><strong>{v}</strong><small>{d}</small></article>)}
      </section>
      <section className="mitis-grid-2">
        <article className="mitis-card"><h2>Carga de datos</h2><p className="mitis-card__sub">CSV o comprobantes electrónicos</p><button className="mitis-upload" type="button"><span><Upload size={28}/><strong>Arrastra tu archivo aquí</strong><span>CSV, XML o PDF · máximo 25 MB</span></span></button></article>
        <article className="mitis-card"><h2>Últimas cargas</h2><p className="mitis-card__sub">Historial reciente</p>
          <table className="mitis-table"><thead><tr><th>Archivo</th><th>Estado</th><th>Hora</th></tr></thead><tbody>{[['ventas-nov.csv','Completado','08:42'],['facturas-3011.xml','Completado','08:36'],['sinpe-semana.csv','En curso…','08:21']].map(([a,s,h]) => <tr key={a}><td>{a}</td><td><span className="mitis-status">{s}</span></td><td>{h}</td></tr>)}</tbody></table>
          <div style={{marginTop:14,padding:12,border:'1px solid var(--dash-border)',borderRadius:12}}><strong style={{fontSize:12}}>Tipo de cambio BCCR</strong><p style={{marginTop:4}}>Compra ₡512,40 · Venta ₡519,85</p></div>
        </article>
      </section>
    </div>
  );
}

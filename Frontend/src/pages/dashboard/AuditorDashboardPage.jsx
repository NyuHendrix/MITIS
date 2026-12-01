import { Download, Eye, ShieldCheck } from 'lucide-react';

export default function AuditorDashboardPage() {
  return (
    <div>
      <div className="mitis-page-head"><div><p>Solo lectura · Hacienda</p><h1>Auditoría fiscal y contable</h1></div><button className="mitis-button primary"><Download size={15}/>Descargar expediente</button></div>
      <section className="mitis-kpi-grid">
        {[['Expedientes','24','Actualizado'],['Eventos trazables','1.284','Completado'],['Alertas','2','En curso…'],['Integridad','100 %','Verificada']].map(([l,v,d]) => <article className="mitis-kpi" key={l}><div className="mitis-kpi__head"><span>{l}</span></div><strong>{v}</strong><small>{d}</small></article>)}
      </section>
      <section className="mitis-grid-2">
        <article className="mitis-card"><h2>Trazabilidad fiscal</h2><p className="mitis-card__sub">Línea de eventos del periodo</p>
          {[['08:42','Factura 3-101-884932','Aceptada por Hacienda'],['08:36','Documento 001000010300000884','Firma validada'],['08:21','Carga ventas-nov.csv','128 archivos procesados'],['Ayer','Tipo de cambio BCCR','Compra ₡512,40']].map(([time,title,text]) => <div className="mitis-flow" key={time}><span className="mitis-flow__icon"><ShieldCheck size={16}/></span><div><strong>{title}</strong><small>{time} · {text}</small></div><button aria-label={`Ver ${title}`}><Eye size={14}/></button></div>)}
        </article>
        <article className="mitis-card"><h2>Reportes descargables</h2><p className="mitis-card__sub">Documentos preparados para Hacienda</p>
          {['Resumen mensual noviembre','Trazabilidad de comprobantes','Libro de ventas y servicios','Detalle SINPE / Datáfono'].map((name) => <div className="mitis-flow" key={name}><span className="mitis-flow__icon">PDF</span><div><strong>{name}</strong><small>PDF · generado 30 nov 2026</small></div><button aria-label={`Descargar ${name}`}><Download size={14}/></button></div>)}
        </article>
      </section>
    </div>
  );
}

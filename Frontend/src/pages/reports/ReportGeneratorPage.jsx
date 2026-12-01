import { useState } from 'react';
import { Download, Sparkles } from 'lucide-react';

export default function ReportGeneratorPage() {
  const [period,setPeriod]=useState('Mayo 2024');
  const [modules,setModules]=useState(['Ventas','Márgenes','Canales']);
  const toggle=(item)=>setModules((current)=>current.includes(item)?current.filter((v)=>v!==item):[...current,item]);
  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Generación serena</p><h1>Configurar reporte rápido</h1></div></div>
      <section className="gov-report-builder">
        <aside className="mitis-card">
          <h2>Configuración</h2><p className="mitis-card__sub">Selecciona el período y los módulos</p>
          <label className="gov-field"><span>Período</span><select value={period} onChange={(e)=>setPeriod(e.target.value)}><option>Mayo 2024</option><option>Junio 2024</option><option>Últimos 30 días</option></select></label>
          <fieldset className="gov-checks"><legend>Módulos</legend>{['Ventas','Márgenes','Canales','Comprobantes','Breidy'].map((item)=><label key={item}><input type="checkbox" checked={modules.includes(item)} onChange={()=>toggle(item)}/><span>{item}</span></label>)}</fieldset>
          <button className="mitis-button primary" style={{width:'100%'}}><Sparkles size={15}/>Generar reporte PDF</button>
        </aside>
        <article className="gov-report-preview">
          <header><span>Café Central S.A.</span><strong>Resumen de Mayo</strong><small>Periodo terminado · San José</small></header>
          <div className="gov-preview-metrics"><div><span>Ventas</span><strong>₡8.450.000</strong></div><div><span>Margen</span><strong>34,2 %</strong></div><div><span>Comprobantes</span><strong>1.284</strong></div></div>
          <h3>Distribución por canal</h3>
          <div className="gov-channel-bars">{[['SINPE Móvil',48],['Datáfono',31],['Efectivo',21]].map(([name,value])=><div key={name}><span>{name}</span><i><b style={{width:`${value}%`}}/></i><strong>{value}%</strong></div>)}</div>
          <button className="mitis-button secondary"><Download size={15}/>Descargar PDF</button>
        </article>
      </section>
    </div>
  );
}

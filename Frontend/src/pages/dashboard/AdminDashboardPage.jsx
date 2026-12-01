import { useState } from 'react';
import { Activity, FileText, Play, RefreshCw, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [syncing, setSyncing] = useState(false);
  const sync = () => { setSyncing(true); window.setTimeout(() => setSyncing(false), 900); };
  const metrics = [
    ['PYMES conectadas','142','+12 %',Users],
    ['Consultas a Breidy','12.840','+8 %',Sparkles],
    ['Archivos factura / CSV','3.420','+18 %',FileText],
    ['Salud de automatizaciones','3 / 3','Operativo',Activity]
  ];

  return (
    <div>
      <section className="mitis-admin-hero">
        <div><p>Panel de control</p><h1>Administración y salud</h1><p>Todo está operando en un ritmo sereno.</p></div>
        <img src="/src/img/chatBot.jpeg" alt="Breidy" />
      </section>
      <div className="mitis-page-head" style={{marginTop:18}}>
        <div><p>{user?.fullName || 'Administrador'} · San José</p><h2 style={{fontFamily:'Newsreader,serif',fontSize:24}}>Resumen operativo</h2></div>
        <div className="mitis-actions">
          <button className="mitis-button secondary" onClick={sync} disabled={syncing}><RefreshCw size={15} />{syncing?'Sincronizando…':'Sincronizar Todo'}</button>
          <button className="mitis-button primary"><ShieldCheck size={15} />Auditoría Exprés</button>
        </div>
      </div>
      <section className="mitis-kpi-grid">
        {metrics.map(([label,value,delta,Icon]) => <article className="mitis-kpi" key={label}><div className="mitis-kpi__head"><span>{label}</span><span><Icon size={16} /></span></div><strong>{value}</strong><small>{delta}</small></article>)}
      </section>
      <section className="mitis-grid-2">
        <article className="mitis-card">
          <h2>Flujos Automatizados Core <span style={{color:'#7FA383'}}>(n8n)</span></h2><p className="mitis-card__sub">Automatizaciones principales del nodo CR-01</p>
          {[
            ['Lectura de Facturas Electrónicas por Correo','Última ejecución hoy 06:18'],
            ['Sincronización Diaria BCCR','Última ejecución hoy 06:00'],
            ['Respaldo Sereno de Comprobantes','Última ejecución ayer 23:30']
          ].map(([title,sub]) => <div className="mitis-flow" key={title}><span className="mitis-flow__icon"><Activity size={17}/></span><div><strong>{title}</strong><small>{sub}</small></div><button aria-label={`Ejecutar ${title}`}><Play size={14}/></button></div>)}
        </article>
        <article className="mitis-card">
          <h2>Breidy AI</h2><p className="mitis-card__sub">Motor de IA e aislamiento de memoria</p>
          <div className="mitis-engine">
            {[['Motor de razonamiento',92],['Memoria contextual',68],['Aislamiento seguro',100]].map(([label,width]) => <div className="mitis-engine__row" key={label}><span>{label} · {width}%</span><div><span style={{width:`${width}%`}} /></div></div>)}
          </div>
        </article>
      </section>
    </div>
  );
}
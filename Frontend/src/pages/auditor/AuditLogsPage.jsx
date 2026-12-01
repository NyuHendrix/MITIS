import { useState } from 'react';
import { Eye, ShieldCheck } from 'lucide-react';

export default function AuditLogsPage() {
  const [tab,setTab]=useState('Acciones');
  const events=[
    ['Ana Vargas','Administrador','Lectura de reporte','Completado','8c21…aa74','30 nov 08:42'],
    ['Carlos Mora','Colaborador','Carga ventas-nov.csv','Completado','5d8f…2b19','30 nov 08:36'],
    ['Sistema Breidy','Agente','Consulta de margen','Completado','ad72…f018','30 nov 08:21'],
    ['Sistema BCCR','Integración','Sincronización diaria','Completado','71be…9cd3','30 nov 06:00']
  ];
  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Rol Auditor · Solo lectura</p><h1>Bitácoras de auditoría</h1></div></div>
      <section className="gov-filters">
        <label><span>Agente</span><select><option>Todos</option><option>Breidy</option><option>BCCR</option><option>Lector de facturas</option></select></label>
        <label><span>Fecha</span><input type="date" defaultValue="2026-11-30"/></label>
        <label><span>Organización</span><select><option>Todas</option><option>Café Central S.A.</option></select></label>
      </section>
      <div className="gov-tabs"><button className={tab==='Acciones'?'active':''} onClick={()=>setTab('Acciones')}>Acciones</button><button className={tab==='Agentes'?'active':''} onClick={()=>setTab('Agentes')}>Agentes</button></div>
      <section className="mitis-grid-2">
        <article className="mitis-card"><h2>{tab}</h2><p className="mitis-card__sub">Eventos trazables e inmutables</p>
          <div className="gov-event-list">{events.map(([user,role,action,result,hash,time])=><div className="gov-event" key={hash}><span className="gov-event-avatar">{user.slice(0,1)}</span><div><strong>{user}</strong><small>{role} · {action}</small><code>{hash}</code></div><div className="gov-event-result"><span className="mitis-status">{result}</span><small>{time}</small></div><button aria-label="Inspeccionar evidencia"><Eye size={14}/></button></div>)}</div>
          <button className="mitis-button secondary">Inspeccionar Modo Evidencia completo</button>
        </article>
        <aside className="gov-seal-card"><ShieldCheck size={30}/><span>Sello Ley 8968</span><strong>Trazabilidad fiscal activa</strong><p>Los eventos están sellados, no pueden editarse y conservan su huella criptográfica.</p><div><small>Retención legal</small><strong>5 años</strong></div></aside>
      </section>
    </div>
  );
}

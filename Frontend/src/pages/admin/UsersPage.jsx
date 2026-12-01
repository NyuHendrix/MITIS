import { useState } from 'react';
import { RotateCcw, ShieldCheck, UserPlus } from 'lucide-react';

export default function UsersPage() {
  const [sent,setSent]=useState(false);
  const users=[['Sofía Vargas','SV','Administrador'],['Carlos Mora','CM','Colaborador'],['Ana Rojas','AR','Cliente'],['Luis Pérez','LP','Auditor']];
  return (
    <div><div className="mitis-page-head"><div><p>Administración de acceso</p><h1>Usuarios y roles</h1></div><button className="mitis-button primary" onClick={()=>setSent(true)}><UserPlus size={15}/>Invitar</button></div>
      {sent&&<div className="mitis-card" style={{marginBottom:14,display:'flex',justifyContent:'space-between',alignItems:'center'}}><span><strong>Invitación enviada</strong><br/><small>Se notificó a ana@cafecentral.cr</small></span><button className="mitis-button secondary"><RotateCcw size={14}/>Reenviar</button></div>}
      <section className="mitis-kpi-grid">{[['Usuarios activos','184','+14'],['Administradores','8','Operativo'],['Colaboradores','42','Activo'],['Auditores','4','Solo lectura']].map(([l,v,d])=><article className="mitis-kpi" key={l}><div className="mitis-kpi__head"><span>{l}</span></div><strong>{v}</strong><small>{d}</small></article>)}</section>
    </div>
  );
}

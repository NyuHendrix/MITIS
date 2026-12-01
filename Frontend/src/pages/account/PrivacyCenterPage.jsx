import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
export default function PrivacyCenterPage() {
  const [ai,setAi]=useState(true);
  const [report,setReport]=useState(true);
  return <div className="gov-page"><div className="mitis-page-head"><div><p>Privacidad</p><h1>Centro de privacidad</h1></div></div><section className="mitis-grid-2"><article className="mitis-card"><h2>Consentimientos</h2><div className="mitis-flow"><div><strong>Análisis con Breidy IA</strong><small>Permitir recomendaciones sobre tus datos</small></div><input type="checkbox" checked={ai} onChange={(e)=>setAi(e.target.checked)} aria-label="Análisis con Breidy IA"/></div><div className="mitis-flow"><div><strong>Informe mensual</strong><small>Resumen enviado por correo</small></div><input type="checkbox" checked={report} onChange={(e)=>setReport(e.target.checked)} aria-label="Informe mensual"/></div></article><article className="mitis-card"><h2>Sello Ley 8968</h2><p className="mitis-card__sub">Protección de datos activa</p><div className="mitis-breidy-recommend"><span style={{width:72,height:72,display:'grid',placeItems:'center',borderRadius:'50%',background:'var(--dash-sage-soft)',color:'var(--dash-primary)'}}><ShieldCheck size={28}/></span><div><strong>Cifrado y aislamiento</strong><p>SHA-256 · TLS 1.3 · Retención según mandato legal.</p></div></div></article></section></div>;
}

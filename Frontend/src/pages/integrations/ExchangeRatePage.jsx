import { useState } from 'react';
import { Copy, Search, ShieldCheck, TrendingUp } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function ExchangeRatePage() {
  const [cedula,setCedula] = useState('');
  const [paused,setPaused] = useState(false);
  const trend = [{d:'1',v:510},{d:'5',v:513},{d:'10',v:511},{d:'15',v:515},{d:'20',v:516},{d:'25',v:512},{d:'30',v:519}];
  const copy = async () => navigator.clipboard?.writeText('₡512,45');
  return (
    <div>
      <div className="mitis-page-head"><div><p>Integraciones · Hacienda / BCCR</p><h1>Tipo de cambio y contribuyentes</h1></div></div>
      <section className="mitis-grid-2">
        <article className="mitis-card">
          <h2>Tipo de cambio BCCR</h2><p className="mitis-card__sub">Actualización del 30 de noviembre de 2026</p>
          <div className="mitis-kpi-grid" style={{gridTemplateColumns:'1fr 1fr',marginTop:12}}>
            <article className="mitis-kpi"><div className="mitis-kpi__head"><span>Compra</span></div><strong>₡512,45</strong></article>
            <article className="mitis-kpi"><div className="mitis-kpi__head"><span>Venta</span></div><strong>₡518,80</strong></article>
          </div>
          <ResponsiveContainer width="100%" height={170}><LineChart data={trend}><XAxis dataKey="d" axisLine={false} tickLine={false}/><YAxis domain={[508,520]} axisLine={false} tickLine={false}/><Tooltip/><Line type="monotone" dataKey="v" stroke="#7FA383" strokeWidth={3} dot={{r:3}}/></LineChart></ResponsiveContainer>
          <button className="mitis-button primary" onClick={copy}><Copy size={15}/>Copiar tipo de cambio para facturación</button>
        </article>
        <article className="mitis-card">
          <h2>Consulta de contribuyente</h2><p className="mitis-card__sub">Datos públicos de Hacienda ATV</p>
          <label style={{display:'grid',gap:7,margin:'14px 0'}}><span style={{fontSize:12}}>Cédula jurídica</span><span style={{display:'flex',gap:8,height:48,border:'1px solid var(--dash-border)',borderRadius:12,background:'var(--dash-bg)',padding:'0 10px',alignItems:'center'}}><ShieldCheck size={16}/><input style={{flex:1,border:0,outline:0,background:'transparent',color:'var(--dash-ink)'}} value={cedula} onChange={e=>setCedula(e.target.value)} placeholder="3-101-xxxxxx"/></span></label>
          <button className="mitis-button secondary" style={{width:'100%'}}><Search size={15}/>Consultar Hacienda</button>
          {cedula && <div className="mitis-flow" style={{marginTop:12}}><span className="mitis-flow__icon"><ShieldCheck size={16}/></span><div><strong>Café Central S.A.</strong><small>Cédula {cedula} · San José · Activo</small></div></div>}
          <div className={paused?'mitis-status pause':'mitis-status'} style={{marginTop:18}}>{paused?'Disponibilidad en pausa serena':'Integración operativa'}</div>
          <button className="mitis-button secondary" style={{marginLeft:8}} onClick={()=>setPaused(!paused)}><TrendingUp size={15}/>{paused?'Reactivar':'Pausar'}</button>
        </article>
      </section>
    </div>
  );
}

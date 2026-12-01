import { useEffect } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const trend = [
  {month:'Abr',v:5.8},{month:'May',v:6.4},{month:'Jun',v:6.1},{month:'Jul',v:7.2},{month:'Ago',v:7.0},{month:'Sep',v:8.42}
];

export default function OwnerDashboardPage() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
    return () => document.documentElement.classList.remove('dark');
  }, []);
  return (
    <div>
      <div className="mitis-page-head">
        <div><p>30 noviembre · San José</p><h1>Buen día, Sofía</h1></div>
        <button className="mitis-button secondary" aria-label="Buscar"><Search size={16} /></button>
      </div>
      <section className="mitis-kpi-grid">
        {[['Ingresos','₡8.420.500','+12,4 %'],['Margen','38,4 %','+2,1 %'],['Pedidos','1.284','+38'],['Ticket','₡6.558','+5,8 %']].map(([label,value,delta]) =>
          <article className="mitis-kpi" key={label}><div className="mitis-kpi__head"><span>{label}</span></div><strong>{value}</strong><small>{delta}</small></article>)}
      </section>
      <section className="mitis-grid-2">
        <article className="mitis-card">
          <h2>Evolución de ingresos</h2><p className="mitis-card__sub">Últimos seis meses</p>
          <ResponsiveContainer width="100%" height={250}><AreaChart data={trend} margin={{top:12,right:8,bottom:0,left:-12}}><defs><linearGradient id="ownerTrend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7FA383" stopOpacity=".5"/><stop offset="100%" stopColor="#7FA383" stopOpacity=".05"/></linearGradient></defs><CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#294235"/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="v" stroke="#7FA383" fill="url(#ownerTrend)" /></AreaChart></ResponsiveContainer>
        </article>
        <article className="mitis-card">
          <h2>Métodos de cobro</h2><p className="mitis-card__sub">Participación este mes</p>
          {[['SINPE Móvil','48 %'],['Tarjeta / Datáfono','31 %'],['Efectivo','21 %']].map(([name,pct]) => <div className="mitis-flow" key={name}><span className="mitis-flow__icon">{name.slice(0,1)}</span><div><strong>{name}</strong><small>{pct}</small></div></div>)}
          <div className="mitis-breidy-recommend"><img src="/src/img/chatBot.jpeg" alt="Breidy"/><div><strong>Breidy recomienda</strong><p>Las ventas del fin de semana mostraron un margen 3,2 % mayor.</p></div></div>
          <label className="mitis-ask"><Sparkles size={15}/><input placeholder="Pregúntale a Breidy…" aria-label="Pregunta a Breidy"/></label>
        </article>
      </section>
    </div>
  );
}

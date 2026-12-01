import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function ProfilePage() {
  const [theme,setTheme]=useState(() => {
    try { return localStorage.getItem('mitis-theme') || 'Claro'; } catch { return 'Claro'; }
  });
  const changeTheme = (value) => {
    setTheme(value);
    document.documentElement.classList.toggle('dark', value === 'Noche del perezoso');
    try { localStorage.setItem('mitis-theme', value); } catch { /* preferencia en memoria */ }
  };
  return (
    <div><div className="mitis-page-head"><div><p>Cuenta personal</p><h1>Perfil y ajustes</h1></div></div>
      <section className="mitis-grid-2">
        <article className="mitis-card"><h2>Datos personales y negocio</h2><p className="mitis-card__sub">Información visible en comprobantes</p>
          <div className="mitis-flow"><span className="mitis-flow__icon">AV</span><div><strong>Sofía Vargas</strong><small>sofía@cafecentral.cr</small></div></div>
          <div className="mitis-flow"><span className="mitis-flow__icon">CC</span><div><strong>Café Central S.A.</strong><small>3-101-884932 · San José</small></div></div>
        </article>
        <article className="mitis-card"><h2>Seguridad y sesiones</h2><p className="mitis-card__sub">Protección activa de la cuenta</p>
          {[['San José · Chrome','Sesión actual'],['San José · Teléfono','Hace 18 minutos'],['San José · Firefox','Hace 2 días']].map(([device,state])=><div className="mitis-flow" key={device}><span className="mitis-flow__icon"><ShieldCheck size={15}/></span><div><strong>{device}</strong><small>{state}</small></div></div>)}
        </article>
      </section>
      <section className="mitis-card" style={{marginTop:14}}>
        <h2>Comunicación y privacidad</h2>
        <div className="mitis-flow"><div><strong>Modo de respuesta</strong><small>Serena y Concisa</small></div></div>
        <div className="mitis-flow"><div><strong>Resumen mensual</strong><small>Informe enviado a tu correo</small></div><span className="mitis-status">Activo</span></div>
      </section>
      <section className="mitis-card" style={{marginTop:14}}>
        <h2>Preferencias</h2>
        <div className="mitis-flow">
          <div><strong>Tema</strong><small>Claro · Noche del perezoso</small></div>
          <div style={{display:'flex',gap:6}}>
            {['Claro','Noche del perezoso'].map((value)=>
              <button type="button" className="mitis-button secondary" style={theme===value?{background:'#3D5A45',color:'#fff'}:{}} key={value} onClick={()=>changeTheme(value)}>{value}</button>
            )}
          </div>
        </div>
      </section>
      <div style={{marginTop:14,border:'1px solid var(--dash-border)',borderRadius:14,padding:14,display:'flex',gap:10,alignItems:'center',background:'var(--dash-paper)'}}><ShieldCheck size={20}/><div><strong>Sello Ley N.º 8968</strong><br/><small>Protección de datos y control patrimonial activo.</small></div></div>
    </div>
  );
}

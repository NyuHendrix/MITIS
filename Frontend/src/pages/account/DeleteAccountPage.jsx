import { useState } from 'react';
import { ArrowRight, Check, Download, LockKeyhole, ShieldCheck } from 'lucide-react';

export default function DeleteAccountPage() {
  const [step,setStep]=useState(1);
  const [otp,setOtp]=useState(['','','','','','']);
  const [confirmed,setConfirmed]=useState(false);
  const updateOtp=(value,index)=>setOtp((current)=>current.map((item,i)=>i===index?value.replace(/\D/g,'').slice(-1):item));
  return (
    <div className="gov-page">
      <div className="mitis-page-head"><div><p>Privacidad y baja</p><h1>Solicitud de baja de cuenta</h1></div></div>
      <div className="gov-stepper" aria-label={`Paso ${step} de 4`}>{['Qué se elimina','Identidad','Confirmación','Plazo de gracia'].map((label,index)=><span className={step>=index+1?'active':''} key={label}>{index+1} {label}</span>)}</div>
      {step===1&&<section className="gov-delete-grid">
        <article className="mitis-card"><h2>Qué se elimina definitivamente</h2><p className="mitis-card__sub">A partir del último día del periodo de gracia</p>{['Perfil y datos personales','Acceso a agentes y sesiones','Ventas, catálogos y preferencias'].map((item)=><div className="gov-delete-row" key={item}><LockKeyhole size={15}/>{item}</div>)}</article>
        <article className="mitis-card"><h2>Qué se conserva por mandato legal</h2><p className="mitis-card__sub">Conforme a la Ley N.º 8968 y obligaciones fiscales</p>{['Registro de consentimiento','Bitácoras fiscales selladas','Comprobantes mínimos legales'].map((item)=><div className="gov-delete-row valid" key={item}><ShieldCheck size={15}/>{item}</div>)}</article>
        <button className="mitis-button secondary"><Download size={15}/>Descargar paquete JSON cifrado</button>
      </section>}
      {step===2&&<section className="gov-identity"><article className="mitis-card"><h2>Verifica tu identidad</h2><p className="mitis-card__sub">Protección de la solicitud de baja</p><label className="gov-field"><span>Contraseña actual</span><input type="password" defaultValue="BreidyCosta1!"/></label><label className="gov-field"><span>Código OTP de 6 dígitos</span><div className="gov-otp">{otp.map((value,index)=><input key={index} value={value} onChange={(e)=>updateOtp(e.target.value,index)} inputMode="numeric" aria-label={`Dígito ${index+1}`}/>)}</div></label><div className="gov-normative"><ShieldCheck size={20}/><div><strong>Respaldo Normativo y Criptográfico</strong><span>SHA-256 / TLS 1.3 · Ley N.º 8968</span></div></div></article></section>}
      {step===3&&<section className="gov-confirm"><article className="mitis-card"><h2>Plazo de gracia de 30 días</h2><p>Podrás conservar tu cuenta y cancelar la solicitud durante este periodo.</p><label className="gov-confirm-check"><input type="checkbox" checked={confirmed} onChange={(e)=>setConfirmed(e.target.checked)}/><span>Confirmo que deseo iniciar la baja de mi cuenta.</span></label></article></section>}
      {step===4&&<section className="gov-final"><div className="gov-approved-icon"><Check size={34}/></div><h1>Tu solicitud está en marcha con serenidad</h1><p>Recibirás actualizaciones en ana@cafecentral.cr.</p><div className="gov-timeline">{['Solicitud registrada','Identidad validada','Plazo de gracia iniciado','Revocación disponible'].map((item,index)=><span className={index<3?'done':''} key={item}><i>{index<3?'✓':index+1}</i>{item}</span>)}</div><div className="gov-certificate"><strong>Certificado de solicitud de baja</strong><code>MITIS-BAJA-2026-30011</code><span>30 de noviembre de 2026 · 22:55</span></div><blockquote>Gracias por haber confiado en MITIS. Tu información seguirá protegida.</blockquote></section>}
      {step<4&&<div className="gov-actions"><button className="mitis-button secondary" onClick={()=>step===3?setStep(1):setStep(Math.max(1,step-1))}>{step===3?'Conservar mi cuenta':'Atrás'}</button><button className="mitis-button primary" disabled={step===3&&!confirmed} onClick={()=>setStep(step+1)}>{step===2?'Validar credenciales y continuar':'Confirmar'} <ArrowRight size={16}/></button></div>}
    </div>
  );
}

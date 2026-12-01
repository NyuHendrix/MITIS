import { useState } from 'react';
import { Check, Mail, ShieldCheck, Upload } from 'lucide-react';

export default function InvoiceReaderPage() {
  const [mailbox,setMailbox]=useState(true);
  const invoices=[
    ['FAC-001028','Café Central S.A.','₡148.500','Validado','3-101-884932'],
    ['FAC-001027','Distribuidora La Finca','₡86.240','Validado','3-102-440018'],
    ['FAC-001026','Eco Papel CR','₡42.800','Firma revisada','3-101-777012']
  ];
  return (
    <div className="agent-page">
      <div className="mitis-page-head"><div><p>Agente fiscal</p><h1>Lector de facturas electrónicas</h1></div><button className="mitis-button primary"><Upload size={15}/>Cargar XML</button></div>
      <section className="invoice-layout">
        <article className="mitis-card">
          <div className="invoice-mailbox"><span><Mail size={20}/></span><div><h2>Buzón de recepción</h2><p>facturas@cafecentral.cr</p></div><button type="button" className={mailbox?'active':''} onClick={()=>setMailbox(!mailbox)} aria-label="Activar buzón"><i/></button></div>
          <div className="invoice-status"><ShieldCheck size={18}/><div><strong>Conexión fiscal activa</strong><span>Última revisión 30 nov 2026 · 08:42</span></div></div>
        </article>
        <article className="mitis-card"><h2>Carga manual</h2><p className="mitis-card__sub">XML de Hacienda o factura PDF</p><button className="agent-upload agent-upload--small" type="button"><Upload size={22}/><strong>Seleccionar documento</strong><span>XML · PDF · máx. 25 MB</span></button></article>
      </section>
      <section className="mitis-card" style={{marginTop:14}}>
        <h2>Comprobantes recientes</h2><p className="mitis-card__sub">Historial de validaciones</p>
        <table className="mitis-table"><thead><tr><th>Documento</th><th>Proveedor</th><th>Cédula</th><th>Total</th><th>Estado</th></tr></thead><tbody>{invoices.map((row)=><tr key={row[0]}>{row.map((value,index)=><td key={value}>{index===4?<span className="mitis-status"><Check size={12}/>{value}</span>:value}</td>)}</tr>)}</tbody></table>
      </section>
    </div>
  );
}

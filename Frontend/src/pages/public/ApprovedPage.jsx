import { Download, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ApprovedPage() {
  return (
    <main className="gov-state gov-state--approved"><section className="gov-state-card">
      <div className="gov-approved-icon"><img src="/src/img/approved.jpeg" alt="Breidy aprobó la operación"/></div>
      <h1>Operación aprobada con serenidad</h1>
      <article className="gov-proof">
        <h2>Detalles del comprobante</h2><div><span>Monto</span><strong>₡450.000,00</strong></div><div><span>Transacción</span><code>FE-2026-300118</code></div><div><span>Fecha</span><strong>30 nov 2026 · 22:55</strong></div><div><span>Sello digital SHA-256</span><code>8c21…aa74</code></div><div><span>Cédula emisor</span><strong>3-101-884932</strong></div>
      </article>
      <div className="gov-approved-metrics"><span><strong>1,4 s</strong><small>Tiempo</small></span><span><strong>SHA-256</strong><small>Sello</small></span><span><strong>SINPE Móvil</strong><small>Canal</small></span></div>
      <div className="gov-actions"><button className="mitis-button primary"><Download size={15}/>Descargar comprobante oficial (PDF)</button><Link className="mitis-button secondary" to="/panel">Volver al Dashboard</Link></div>
      <p className="gov-security"><ShieldCheck size={14}/>Conexión cifrada · Ley N.º 8968</p>
    </section></main>
  );
}

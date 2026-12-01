import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
export default function ForbiddenPage() {
  return (
    <main className="gov-state gov-state--denied"><section className="gov-state-card">
      <div className="gov-denied-mascot"><img src="/src/img/Dennied.jpeg" alt="Breidy denegó el acceso"/></div>
      <span className="gov-state-chip">Revisión requerida · Motivo de seguridad</span>
      <h1>Acceso denegado con serenidad</h1>
      <div className="gov-operation"><strong>Motivo</strong><span>Sesión no autorizada para esta organización.</span><strong>Código</strong><code>ERR-SEC-8968-04</code><strong>Nivel de impacto</strong><span>Contenido protegido</span></div>
      <div className="gov-denied-options"><article><ShieldAlert size={20}/><strong>Tus datos permanecen intactos</strong><span>No realizamos cambios en tu cuenta.</span></article><article><ShieldAlert size={20}/><strong>Revisión guiada disponible</strong><span>Podemos ayudarte a verificar los permisos.</span></article></div>
      <div className="gov-actions"><Link className="mitis-button primary" to="/ingresar">Reintentar operación con calma <ArrowRight size={16}/></Link><Link className="mitis-button secondary" to="/breidy">Consultar a Breidy <span>(Modo Soporte)</span></Link></div>
    </section></main>
  );
}

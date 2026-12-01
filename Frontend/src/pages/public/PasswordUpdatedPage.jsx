import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Building2, Check, Clock3, ShieldCheck } from 'lucide-react';
import AuthFooter from '../../components/auth/AuthFooter.jsx';

export default function PasswordUpdatedPage() {
  const location = useLocation();
  const registration = location.state?.registration;
  const organization = location.state?.organization || 'Café Central S.A.';
  const email = location.state?.email || 'ana@cafecentral.cr';

  return (
    <main className="auth-page auth-updated">
      <section className="auth-updated__shell">
        <div className="auth-updated__check"><Check size={38} /></div>
        <span className="auth-eyebrow">{registration ? 'CUENTA CREADA' : 'SEGURIDAD DE CUENTA'}</span>
        <h1>{registration ? 'Tu espacio sereno está listo' : 'Tu contraseña ha sido actualizada'}</h1>
        <p className="auth-lead">{registration ? 'Bienvenida a MITIS.' : 'Está lista para usar.'}</p>

        <div className="auth-updated__card">
          <div><span className="auth-commerce__icon"><Building2 size={18} /></span><span><small>Comercio</small><strong>{organization}</strong></span></div>
          <div><span><small>Correo</small><strong>{email}</strong></span></div>
          <div><span className="auth-status"><Check size={13} /> Clave robusta activa</span><span><Clock3 size={13} /> 30 nov 2026 · 22:08</span></div>
        </div>

        <Link className="auth-primary" to="/ingresar">Iniciar sesión ahora <ArrowRight size={18} /></Link>
        <Link className="auth-secondary" to="/panel/cliente">Ir al Dashboard de Cliente <ArrowRight size={18} /></Link>
        <div className="auth-juridical">
          <ShieldCheck size={20} />
          <div><strong>Seguridad jurídica y patrimonial</strong><span>Protección de datos conforme a la Ley N.º 8968.</span></div>
        </div>
      </section>
      <AuthFooter />
    </main>
  );
}

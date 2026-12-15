import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { authApi } from '../../api/auth.api.js';
import AuthFooter from '../../components/auth/AuthFooter.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authApi.forgotPassword({ email });
      setSent(true);
    } catch (caught) {
      setError(caught.message || 'No pudimos iniciar la solicitud. Inténtalo de nuevo más tarde.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page auth-recovery">
      <section className="auth-recovery__shell">
        <div className="auth-recovery__visual">
          <img src="/src/img/MITIS-Logo.jpeg" alt="MITIS" className="auth-logo" />
          <blockquote>Con cuidado, todo vuelve<br />a su lugar.</blockquote>
          <img src="/src/img/approved.jpeg" alt="Breidy aprobando" />
        </div>
        <div className="auth-recovery__content">
          <Link className="auth-back" to="/ingresar"><ArrowLeft size={16} /> Volver al inicio de sesión</Link>
          <span className="auth-eyebrow">CUIDADO DE CUENTA</span>
          <h1>Recupera tu acceso con calma</h1>
          <div className="auth-recovery__stepper" aria-label="Paso 1 de 3">
            <span className="active">1 Solicitud</span><i /><span className={sent ? 'active' : ''}>2 Enlace</span><i /><span>3 Cambio</span>
          </div>
          {!sent ? (
            <form onSubmit={submit}>
              <p className="auth-lead">Indica el correo profesional asociado a tu cuenta.</p>
              <label><span>Correo profesional</span><div className="auth-field-control"><Mail size={17} /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ana@cafecentral.cr" /></div></label>
              {error && <div className="auth-alert" role="alert">{error}</div>}
              <button className="auth-primary" type="submit" disabled={busy}>{busy ? 'Preparando enlace…' : 'Enviar enlace de recuperación'} <ArrowRight size={18} /></button>
            </form>
          ) : (
            <div className="auth-mail-state">
              <div className="auth-mail-state__icon"><Mail size={22} /></div>
              <h2>Revisa tu correo</h2>
              <p>Enlace disponible por 30 minutos. Si no aparece, revisa tu carpeta de correo no deseado.</p>
              <details>
                <summary>Paso 2: Nueva contraseña</summary>
                <p>Desde el enlace podrás crear una clave robusta y cerrar las demás sesiones abiertas.</p>
              </details>
              <Link className="auth-secondary" to="/ingresar"><ArrowLeft size={16} /> Volver al inicio de sesión</Link>
            </div>
          )}
          <p className="auth-security"><ShieldCheck size={15} /> Proceso protegido · Ley N.º 8968</p>
        </div>
      </section>
      <AuthFooter compact />
    </main>
  );
}

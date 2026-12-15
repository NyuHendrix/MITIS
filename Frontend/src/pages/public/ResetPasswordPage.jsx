import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Building2, Check, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { authApi } from '../../api/auth.api.js';
import AuthFooter from '../../components/auth/AuthFooter.jsx';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const token = params.get('token');

  const rules = [
    password.length >= 8,
    /[0-9!@#$]/.test(password),
    !/(123|abc|qwerty)/i.test(password)
  ];
  const strength = rules.filter(Boolean).length;

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!token) return setError('El enlace no es válido o ya venció. Solicita uno nuevo.');
    if (strength < 3) return setError('Usa una contraseña que cumpla las tres reglas de seguridad.');
    if (password !== confirmation) return setError('Las contraseñas deben coincidir.');
    setBusy(true);
    try {
      await authApi.resetPassword({ token, password });
      navigate('/contrasena-actualizada', { replace: true });
    } catch (caught) {
      setError(caught.message || 'No pudimos actualizar la contraseña.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page auth-reset">
      <section className="auth-reset__shell">
        <div className="auth-reset__visual">
          <img src="/src/img/MITIS-Logo.jpeg" alt="MITIS" className="auth-logo" />
          <blockquote>Sin prisas.<br />Con seguridad.</blockquote>
          <img src="/src/img/Loading.jpeg" alt="Breidy procesando" />
        </div>
        <form className="auth-reset__form" onSubmit={submit}>
          <span className="auth-eyebrow">NUEVA CLAVE</span>
          <h1>Crea tu nueva contraseña</h1>
          <div className="auth-commerce"><span className="auth-commerce__icon"><Building2 size={18} /></span><div><small>Comercio asociado</small><strong>Café Central S.A.</strong></div><Check size={17} /></div>
          <label><span>Nueva contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" aria-label="Mostrar contraseña" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          <div className="auth-password-rules">
            {[
              'Mínimo 8 caracteres',
              'Número o símbolo',
              'Sin secuencias predecibles'
            ].map((rule, index) => <span className={rules[index] ? 'valid' : ''} key={rule}><Check size={13} />{rule}</span>)}
          </div>
          <div className="auth-strength auth-strength--reset">
            <div><span>Fortaleza</span><strong>{strength === 3 ? 'Robusta 3 de 3' : `${strength} de 3`}</strong></div>
            <div className="auth-strength__bars">{[1, 2, 3].map((number) => <span key={number} className={number <= strength ? 'active' : ''} />)}</div>
          </div>
          <label><span>Confirmar contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></div></label>
          {error && <div className="auth-alert" role="alert">{error}</div>}
          <button className="auth-primary" type="submit" disabled={busy}>{busy ? 'Actualizando…' : 'Actualizar e iniciar sesión'} <ArrowRight size={18} /></button>
          <p className="auth-security">Sin prisas. Al guardar, cerramos cualquier otra sesión abierta.</p>
          <Link className="auth-forgot" to="/ingresar">Volver al inicio de sesión</Link>
        </form>
      </section>
      <AuthFooter compact />
    </main>
  );
}

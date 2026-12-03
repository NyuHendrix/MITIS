import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, ExternalLink, Eye, EyeOff, FileText, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { authApi } from '../../api/auth.api.js';
import AuthFooter from '../../components/auth/AuthFooter.jsx';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    organization: '', fullName: '', email: '', password: '', confirmation: '',
    taxId: '', activity: 'Cafetería', channels: ['SINPE Móvil'], regime: 'Simplificado',
    terms: false, privacy: false, ai: false, monthlyReport: false
  });

  const strength = [
    form.password.length >= 8,
    /[0-9!@#$]/.test(form.password),
    /[A-Z]/.test(form.password) && !/password/i.test(form.password)
  ].filter(Boolean).length;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const toggleChannel = (channel) => setForm((current) => ({
    ...current,
    channels: current.channels.includes(channel)
      ? current.channels.filter((item) => item !== channel)
      : [...current.channels, channel]
  }));

  function nextStep() {
    setError('');
    if (step === 1) {
      if (!form.fullName.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) return setError('Completa tu nombre y un correo válido.');
      if (form.password.length < 8 || form.password !== form.confirmation) return setError('La contraseña debe tener al menos 8 caracteres y coincidir.');
    }
    if (step === 2 && !form.organization.trim()) return setError('Indica el nombre de tu comercio.');
    setStep((current) => Math.min(3, current + 1));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.terms || !form.privacy) return setError('Acepta los Términos y la Política de Privacidad para continuar.');
    setBusy(true);
    setError('');
    try {
      await authApi.register(form);
      navigate('/contrasena-actualizada', { replace: true, state: { registration: true, email: form.email, organization: form.organization } });
    } catch (caught) {
      setError(
        (Array.isArray(caught.details) && caught.details.join(' '))
        || caught.message
        || 'No pudimos crear tu cuenta. Inténtalo de nuevo.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page auth-register">
      <section className="auth-register__shell">
        <header className="auth-register__header">
          <Link to="/" className="auth-brand"><img src="/src/img/MITIS-Logo.jpeg" alt="" /><span>MITIS</span></Link>
          <div className="auth-stepper" aria-label={`Paso ${step} de 3`}>
            {[1, 2, 3].map((number) => <span key={number} className={number <= step ? 'active' : ''}>{number}</span>)}
            <small>Paso {step} de 3</small>
          </div>
        </header>

        <form className="auth-register__form" onSubmit={submit} noValidate>
          {step === 1 && (
            <>
              <span className="auth-eyebrow">COMIENZA CON CALMA</span>
              <h1>Crea tu espacio de trabajo sereno</h1>
              <p className="auth-lead">Primero tus datos de acceso.</p>
              <label><span>Nombre completo</span><div className="auth-field-control"><UserRound size={17} /><input value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Ana Vargas" /></div></label>
              <label><span>Correo profesional</span><div className="auth-field-control"><Mail size={17} /><input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="ana@cafecentral.cr" /></div></label>
              <label><span>Contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Mínimo 8 caracteres" /><button type="button" aria-label="Mostrar contraseña" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
              <label><span>Confirmar contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={form.confirmation} onChange={(e) => update('confirmation', e.target.value)} placeholder="Repite tu contraseña" /></div></label>
              <PasswordStrength strength={strength} />
            </>
          )}

          {step === 2 && (
            <>
              <span className="auth-eyebrow">TU COMERCIO</span>
              <h1>Cuéntanos sobre tu negocio</h1>
              <p className="auth-lead">Personalizaremos Breidy para tu operación.</p>
              <label><span>Nombre del negocio</span><div className="auth-field-control"><Building2 size={17} /><input value={form.organization} onChange={(e) => update('organization', e.target.value)} placeholder="Café Central S.A." /></div></label>
              <label><span>Cédula jurídica <small>(opcional)</small></span><div className="auth-field-control"><ShieldCheck size={17} /><input value={form.taxId} onChange={(e) => update('taxId', e.target.value)} placeholder="3-101-xxxxxx" /></div></label>
              <fieldset><legend>Actividad</legend><div className="auth-choice-grid">{['Cafetería', 'Retail', 'Servicios', 'Gastronomía'].map((item) => <button type="button" className={form.activity === item ? 'selected' : ''} key={item} onClick={() => update('activity', item)}>{item}</button>)}</div></fieldset>
              <fieldset><legend>Canales de venta</legend><div className="auth-choice-grid">{['SINPE Móvil', 'Datáfono', 'Efectivo', 'Transferencia'].map((item) => <button type="button" className={form.channels.includes(item) ? 'selected' : ''} key={item} onClick={() => toggleChannel(item)}>{form.channels.includes(item) && <Check size={14} />}{item}</button>)}</div></fieldset>
              <fieldset><legend>Régimen</legend><div className="auth-choice-grid">{['Simplificado', 'Tradicional', 'Definir más adelante'].map((item) => <button type="button" className={form.regime === item ? 'selected' : ''} key={item} onClick={() => update('regime', item)}>{item}</button>)}</div></fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <span className="auth-eyebrow">PRIVACIDAD</span>
              <h1>Tus datos te pertenecen</h1>
              <p className="auth-lead">Control total sobre tu información y tus agentes.</p>
              <div className="auth-legal-documents" aria-label="Documentos legales">
                <Link className="auth-legal-button" to="/terminos"><FileText size={18} /><span>Términos y condiciones</span><ExternalLink size={16} /></Link>
                <Link className="auth-legal-button" to="/privacidad"><ShieldCheck size={18} /><span>Política de privacidad</span><ExternalLink size={16} /></Link>
              </div>
              <label className="auth-check"><input type="checkbox" checked={form.terms} onChange={(e) => update('terms', e.target.checked)} /><span>He leído y acepto los Términos y condiciones.</span></label>
              <label className="auth-check"><input type="checkbox" checked={form.privacy} onChange={(e) => update('privacy', e.target.checked)} /><span>He leído y acepto la Política de privacidad.</span></label>
              <label className="auth-switch-row"><span><strong>Análisis con Breidy IA</strong><small>Permitir recomendaciones sobre tus datos</small></span><input type="checkbox" checked={form.ai} onChange={(e) => update('ai', e.target.checked)} /><i /></label>
              <label className="auth-switch-row"><span><strong>Informe mensual opcional</strong><small>Resumen tranquilo enviado por correo</small></span><input type="checkbox" checked={form.monthlyReport} onChange={(e) => update('monthlyReport', e.target.checked)} /><i /></label>
              <div className="auth-control-card"><ShieldCheck size={22} /><div><strong>Control total en tus manos</strong><span>Puedes cambiar estos permisos desde la privacidad de tu cuenta.</span></div></div>
            </>
          )}

          {error && <div className="auth-alert" role="alert">{error}</div>}
          <div className="auth-register__actions">
            {step > 1 && <button type="button" className="auth-secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Atrás</button>}
            {step < 3
              ? <button type="button" className="auth-primary" onClick={nextStep}>{step === 1 ? 'Continuar a tu negocio' : 'Continuar'} <ArrowRight size={18} /></button>
              : <button type="submit" className="auth-primary" disabled={busy}>{busy ? 'Creando tu cuenta…' : 'Crear mi cuenta'} <ArrowRight size={18} /></button>}
          </div>
        </form>
      </section>
      <AuthFooter compact />
    </main>
  );
}

function PasswordStrength({ strength }) {
  return (
    <div className="auth-strength">
      <div><span>Fortaleza</span><strong>{strength === 3 ? 'Robusta' : strength === 2 ? 'Media' : 'Inicial'}</strong></div>
      <div className="auth-strength__bars">{[1, 2, 3].map((number) => <span key={number} className={number <= strength ? 'active' : ''} />)}</div>
    </div>
  );
}

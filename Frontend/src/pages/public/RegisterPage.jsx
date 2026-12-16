import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, ExternalLink, Eye, EyeOff, FileText, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { authApi } from '../../api/auth.api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthFooter from '../../components/auth/AuthFooter.jsx';
import TurnstileWidget from '../../components/auth/TurnstileWidget.jsx';
import { clearAuthDraft, readAuthDraft, writeAuthDraft } from '../../utils/authDraftStorage.js';
import { beginGoogleOAuth, clearSupabaseOAuthSession, getSupabaseClient } from '../../services/supabaseAuth.js';
import { announceAuthSessionChange } from '../../utils/authSessionSync.js';
import { PLANS } from '../../data/landingData.js';
import env from '../../config/env.js';

const REGISTER_DRAFT = 'register';

function getRegistrationDraft() {
  const draft = readAuthDraft(REGISTER_DRAFT);
  const savedForm = draft?.form && typeof draft.form === 'object' ? draft.form : {};
  const step = Number.isInteger(draft?.step) && draft.step >= 1 && draft.step <= 3 ? draft.step : 1;

  return {
    step,
    form: {
      organization: typeof savedForm.organization === 'string' ? savedForm.organization : '',
      fullName: typeof savedForm.fullName === 'string' ? savedForm.fullName : '',
      email: typeof savedForm.email === 'string' ? savedForm.email : '',
      password: '',
      confirmation: '',
      taxId: typeof savedForm.taxId === 'string' ? savedForm.taxId : '',
      activity: typeof savedForm.activity === 'string' ? savedForm.activity : 'Cafetería',
      channels: Array.isArray(savedForm.channels) ? savedForm.channels.filter((item) => typeof item === 'string') : ['SINPE Móvil'],
      regime: typeof savedForm.regime === 'string' ? savedForm.regime : 'Simplificado',
      terms: savedForm.terms === true,
      privacy: savedForm.privacy === true,
      ai: savedForm.ai === true,
      monthlyReport: savedForm.monthlyReport === true
    }
  };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const googleCallback = searchParams.get('oauth') === 'google';
  const [initialDraft] = useState(getRegistrationDraft);
  const [step, setStep] = useState(initialDraft.step);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [googlePending, setGooglePending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileError, setTurnstileError] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [form, setForm] = useState(initialDraft.form);
  const planSlug = location.state?.plan || searchParams.get('plan') || 'esencial';
  const selectedPlan = PLANS.find((plan) => plan.slug === planSlug) || PLANS[0];
  const billingCycle = (location.state?.cycle || searchParams.get('ciclo')) === 'anual' ? 'anual' : 'mensual';

  const strength = [
    form.password.length >= 8,
    /[0-9!@#$]/.test(form.password),
    /[A-Z]/.test(form.password) && !/password/i.test(form.password)
  ].filter(Boolean).length;

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const handleTurnstileToken = (token) => {
    setTurnstileToken(token);
    if (token) setTurnstileError('');
  };
  const handleTurnstileError = () => {
    setTurnstileToken('');
    setTurnstileError('No pudimos cargar la verificación de seguridad. Revisa tu conexión y recarga la página.');
  };
  const toggleChannel = (channel) => setForm((current) => ({
    ...current,
    channels: current.channels.includes(channel)
      ? current.channels.filter((item) => item !== channel)
      : [...current.channels, channel]
  }));

  useEffect(() => {
    const safeForm = { ...form };
    delete safeForm.password;
    delete safeForm.confirmation;
    writeAuthDraft(REGISTER_DRAFT, { step, form: safeForm });
  }, [form, step]);

  useEffect(() => {
    if (!googleCallback) return undefined;
    let active = true;

    async function loadGoogleIdentity() {
      try {
        const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
        if (sessionError) throw sessionError;
        const user = data.session?.user;
        if (!user?.email) throw new Error('La sesión de Google expiró. Vuelve a intentarlo.');
        if (!active) return;

        setGooglePending(true);
        setForm((current) => ({
          ...current,
          email: user.email,
          fullName: typeof user.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : current.fullName
        }));
      } catch (caught) {
        if (active) setError(caught.message || 'No pudimos recuperar tu cuenta de Google.');
      }
    }

    loadGoogleIdentity();
    return () => { active = false; };
  }, [googleCallback]);

  function nextStep() {
    setError('');
    if (step === 1) {
      if (!form.fullName.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) return setError('Completa tu nombre y un correo válido.');
      if (!googlePending && (form.password.length < 8 || form.password !== form.confirmation)) return setError('La contraseña debe tener al menos 8 caracteres y coincidir.');
    }
    if (step === 2 && !form.organization.trim()) return setError('Indica el nombre de tu comercio.');
    setStep((current) => Math.min(3, current + 1));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.terms || !form.privacy) return setError('Acepta los Términos y la Política de Privacidad para continuar.');
    if (env.turnstileSiteKey && !turnstileToken) {
      return setError('Completa la verificación de seguridad para crear tu cuenta.');
    }
    setBusy(true);
    setError('');
    try {
      if (googlePending) {
        const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
        if (sessionError) throw sessionError;
        if (!data.session?.access_token) throw new Error('La sesión de Google expiró. Vuelve a intentarlo.');

        await authApi.googleRegister({
          accessToken: data.session.access_token,
          fullName: form.fullName,
          organization: form.organization,
          taxId: form.taxId,
          plan: selectedPlan.slug,
          billingCycle,
          termsAccepted: form.terms,
          privacyAccepted: form.privacy,
          aiRecommendations: form.ai,
          monthlyReport: form.monthlyReport,
          turnstileToken
        });
        announceAuthSessionChange();
        try {
          await clearSupabaseOAuthSession();
        } catch (cleanupError) {
          console.error('No se pudo limpiar la sesión temporal de Google.', cleanupError);
        }
        clearAuthDraft(REGISTER_DRAFT);
        window.location.replace('/panel');
        return;
      }

      await register({ ...form, plan: selectedPlan.slug, billingCycle, turnstileToken });
      clearAuthDraft(REGISTER_DRAFT);
      navigate('/panel/cliente', { replace: true });
    } catch (caught) {
      setError(
        (Array.isArray(caught.details) && caught.details.join(' '))
        || caught.message
        || 'No pudimos crear tu cuenta. Inténtalo de nuevo.'
      );
      // El token de Turnstile es de un solo uso: se solicita uno nuevo tras un error.
      setTurnstileToken('');
      setTurnstileResetKey((current) => current + 1);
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
              <p className="auth-lead">{googlePending ? 'Tu identidad ya fue verificada con Google.' : 'Primero tus datos de acceso.'}</p>
              <div className="auth-plan-selection">
                <span>Plan seleccionado</span>
                <strong>{selectedPlan.name} · {billingCycle === 'anual' ? 'Anual' : 'Mensual'}</strong>
                <Link to="/planes">Cambiar plan</Link>
              </div>
              <label><span>Nombre completo</span><div className="auth-field-control"><UserRound size={17} /><input value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Ana Vargas" /></div></label>
              <label><span>Correo profesional</span><div className="auth-field-control"><Mail size={17} /><input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="ana@cafecentral.cr" readOnly={googlePending} /></div></label>
              {!googlePending && (
                <>
                  <label><span>Contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Mínimo 8 caracteres" /><button type="button" aria-label="Mostrar contraseña" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
                  <label><span>Confirmar contraseña</span><div className="auth-field-control"><ShieldCheck size={17} /><input type={showPassword ? 'text' : 'password'} value={form.confirmation} onChange={(e) => update('confirmation', e.target.value)} placeholder="Repite tu contraseña" /></div></label>
                  <PasswordStrength strength={strength} />
                  <button type="button" className="auth-secondary auth-google" onClick={async () => {
                    setBusy(true);
                    setError('');
                    try {
                      await beginGoogleOAuth();
                    } catch (caught) {
                      setError(caught.message || 'No pudimos iniciar el registro con Google.');
                      setBusy(false);
                    }
                  }} disabled={busy}>
                    <span aria-hidden="true">G</span> Registrarme con Google
                  </button>
                </>
              )}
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
              {env.turnstileSiteKey && (
                <>
                  <TurnstileWidget
                    key={turnstileResetKey}
                    onToken={handleTurnstileToken}
                    onError={handleTurnstileError}
                  />
                  {turnstileError && <div className="auth-alert" role="alert">{turnstileError}</div>}
                </>
              )}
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

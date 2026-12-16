/**
 * @module src/pages/public/LoginPage
 * @responsibility Login sereno con validación de formulario y errores tranquilos.
 * @requirements RF-02, RNF-06
 */
import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { COPY } from '../../config/copy.es.js';
import AuthFooter from '../../components/auth/AuthFooter.jsx';
import ShinyText from '../../components/ShinyText.jsx';
import TurnstileWidget from '../../components/auth/TurnstileWidget.jsx';
import env from '../../config/env.js';
import { demoAdminCredentials } from '../../api/auth.api.js';
import { clearAuthDraft, readAuthDraft, writeAuthDraft } from '../../utils/authDraftStorage.js';
import { beginGoogleOAuth, signOutGlobal } from '../../services/supabaseAuth.js';

const LOGIN_DRAFT = 'login';

export default function LoginPage() {
  const { login, isAuthenticated, booting } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(() => {
    const draft = readAuthDraft(LOGIN_DRAFT);
    return {
      email: typeof draft?.email === 'string' ? draft.email : '',
      password: ''
    };
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [variant, setVariant] = useState('split');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileError, setTurnstileError] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  // Al montar la página de login, cerrar cualquier sesión residual de Supabase
  // para evitar acumulación de sesiones huérfanas antes de un nuevo inicio de sesión.
  useEffect(() => {
    let mounted = true;
    async function cleanupResidualSupabaseSession() {
      try {
        await signOutGlobal();
      } catch {
        // Si no hay sesión de Supabase o no está configurado, ignorar.
      }
    }
    if (mounted) {
      cleanupResidualSupabaseSession();
    }
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    writeAuthDraft(LOGIN_DRAFT, { email: form.email });
  }, [form.email]);

  // Si ya hay una sesión válida, no hay motivo para permanecer en la ruta de ingreso:
  // llevar al usuario directamente a su panel para evitar bucles en /ingresar.
  useEffect(() => {
    if (!booting && isAuthenticated) {
      navigate('/panel', { replace: true });
    }
  }, [booting, isAuthenticated, navigate]);

  const handleTurnstileToken = (token) => {
    setTurnstileToken(token);
    if (token) setTurnstileError('');
  };
  const handleTurnstileError = () => {
    setTurnstileToken('');
    setTurnstileError('No pudimos cargar la verificación de seguridad. Revisa tu conexión y recarga la página.');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Ingresa un correo válido.';
    if (!form.password) errs.password = 'Ingresa tu contraseña.';
    if (Object.keys(errs).length) return setErrors(errs);

    if (env.turnstileSiteKey && !turnstileToken) {
      return setErrorTurnstile('Completa la verificación de seguridad para iniciar sesión.');
    }
    setBusy(true);
    try {
      await login({ email: form.email, password: form.password, turnstileToken });
      clearAuthDraft(LOGIN_DRAFT);
      notify(COPY.welcomeBack);
      const from = location.state?.from?.pathname;
      const destino = from && from !== '/ingresar' && from !== '/login' ? from : '/panel';
      navigate(destino, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
      // El token de Turnstile es de un solo uso: se solicita uno nuevo tras un error.
      setTurnstileToken('');
      setTurnstileResetKey((current) => current + 1);
      if (typeof window !== 'undefined' && window.turnstile) {
        window.turnstile.reset();
      }
    } finally {
      setBusy(false);
    }
  };

  const setErrorTurnstile = (message) => {
    setTurnstileError(message);
    setErrors({ form: message });
  };

  const onGoogleLogin = async () => {
    setErrors({});
    setBusy(true);
    try {
      await beginGoogleOAuth();
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  };

  return (
    <main className={`auth-page auth-login auth-login--${variant}`}>
      <div className="auth-variant-switch" aria-label="Variante visual">
        <button type="button" className={variant === 'split' ? 'active' : ''} onClick={() => setVariant('split')}>Tarjeta partida</button>
        <button type="button" className={variant === 'jungle' ? 'active' : ''} onClick={() => setVariant('jungle')}>Selva</button>
      </div>

      {variant === 'split' ? (
        <section className="auth-split" aria-label="Iniciar sesión">
          <aside className="auth-split__visual">
            <img src="/src/img/MITIS-Logo.jpeg" alt="MITIS" className="auth-logo" />
            <div className="auth-split__quote">
              <Sparkles size={22} />
              <blockquote>Todo a su ritmo.<br />Tus datos están aquí.</blockquote>
            </div>
            <img src="/src/img/chatBot.jpeg" alt="Breidy" className="auth-split__sloth" />
            <span className="auth-mobile-chip">Hacienda v4.4 conectado</span>
          </aside>
          <form className="auth-split__form" onSubmit={onSubmit} noValidate>
            <div>
              <span className="auth-eyebrow">CUIDADO DE CUENTA</span>
              <h1>
                <ShinyText
                  text="Bienvenido de nuevo"
                  color="#243c2c"
                  shineColor="#8eae93"
                  speed={2.8}
                  shineWidth={26}
                  trigger="view"
                  className="auth-login__shiny-title"
                />
              </h1>
              <p>Ingresa a tu espacio sereno.</p>
            </div>
            {errors.form && <div className="auth-alert" role="alert">{errors.form}</div>}
            <AuthFields form={form} setForm={setForm} errors={errors} showPassword={showPassword} setShowPassword={setShowPassword} />
            {env.useMocks && <DemoCredentials />}
            <button type="button" className="auth-secondary auth-google" onClick={onGoogleLogin} disabled={busy}>
              <span aria-hidden="true">G</span> Continuar con Google
            </button>
            {env.turnstileSiteKey && (
              <>
                <TurnstileWidget
                  key={turnstileResetKey}
                  action="login"
                  onToken={handleTurnstileToken}
                  onError={handleTurnstileError}
                />
                {turnstileError && <div className="auth-alert" role="alert">{turnstileError}</div>}
              </>
            )}
            <Link className="auth-forgot" to="/recuperar">¿Olvidaste tu contraseña?</Link>
            <button className="auth-primary" type="submit" disabled={busy}>{busy ? COPY.loadingShort : 'Iniciar sesión'} <ArrowRight size={18} /></button>
            <p className="auth-account">¿Aún no tienes cuenta? <Link to="/registro">Crear una cuenta</Link></p>
            <p className="auth-security"><ShieldCheck size={15} /> Conexión cifrada con HTTPS · Ley 8968</p>
          </form>
        </section>
      ) : (
        <section className="auth-jungle" aria-label="Iniciar sesión">
          <div className="auth-jungle__glow" />
          <form className="auth-jungle__card" onSubmit={onSubmit} noValidate>
            <img src="/src/img/MITIS-Logo.jpeg" alt="MITIS" className="auth-logo" />
            {errors.form && <div className="auth-alert" role="alert">{errors.form}</div>}
            <AuthFields form={form} setForm={setForm} errors={errors} showPassword={showPassword} setShowPassword={setShowPassword} userLabel />
            {env.useMocks && <DemoCredentials />}
            <button type="button" className="auth-secondary auth-google" onClick={onGoogleLogin} disabled={busy}>
              <span aria-hidden="true">G</span> Continuar con Google
            </button>
            {env.turnstileSiteKey && (
              <>
                <TurnstileWidget
                  key={turnstileResetKey}
                  action="login"
                  onToken={handleTurnstileToken}
                  onError={handleTurnstileError}
                />
                {turnstileError && <div className="auth-alert" role="alert">{turnstileError}</div>}
              </>
            )}
            <Link className="auth-forgot" to="/recuperar">¿Olvidaste tu contraseña?</Link>
            <button className="auth-primary" type="submit" disabled={busy}>{busy ? COPY.loadingShort : 'Iniciar Sesión'} <ArrowRight size={18} /></button>
            <p className="auth-jungle__seal"><ShieldCheck size={14} /> Pura Vida Data Security · Costa Rica</p>
          </form>
        </section>
      )}
      <AuthFooter compact />
    </main>
  );
}

function DemoCredentials() {
  return (
    <p className="auth-demo-note">
      <strong>Cuenta demo de administrador</strong><br />
      Correo: <code>{demoAdminCredentials.email}</code><br />
      Contraseña: <code>{demoAdminCredentials.password}</code>
    </p>
  );
}

function AuthFields({ form, setForm, errors, showPassword, setShowPassword, userLabel = false }) {
  return (
    <div className="auth-fields">
      <label htmlFor="email">
        <span>{userLabel ? 'Usuario' : 'Correo'}</span>
        <div className="auth-field-control">
          <Mail size={17} />
          <input id="email" type="email" autoComplete="email" placeholder="ana@cafecentral.cr"
            value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}
            aria-invalid={Boolean(errors.email)} />
        </div>
        {errors.email && <small role="alert">{errors.email}</small>}
      </label>
      <label htmlFor="password">
        <span>Contraseña</span>
        <div className="auth-field-control">
          <LockKeyhole size={17} />
          <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••"
            value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })}
            aria-invalid={Boolean(errors.password)} />
          <button type="button" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {errors.password && <small role="alert">{errors.password}</small>}
      </label>
    </div>
  );
}
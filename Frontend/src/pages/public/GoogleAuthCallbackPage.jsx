import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthFooter from '../../components/auth/AuthFooter.jsx';
import { authApi } from '../../api/auth.api.js';
import { clearSupabaseOAuthSession, getSupabaseClient } from '../../services/supabaseAuth.js';
import { announceAuthSessionChange } from '../../utils/authSessionSync.js';

export default function GoogleAuthCallbackPage() {
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function finishGoogleSignIn() {
      try {
        const client = getSupabaseClient();
        const callbackParams = new URLSearchParams(window.location.search);
        const callbackHash = new URLSearchParams(window.location.hash.slice(1));
        const callbackError = [
          callbackParams.get('error_description'),
          callbackHash.get('error_description'),
          callbackParams.get('error'),
          callbackHash.get('error'),
          callbackParams.get('error_code'),
          callbackHash.get('error_code')
        ].find(Boolean);
        if (callbackError) throw new Error(callbackError);

        const code = callbackParams.get('code');
        if (code) {
          const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        const { data, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        if (!data.session?.access_token) {
          throw new Error('No pudimos completar el acceso con Google. Inténtalo otra vez.');
        }

        try {
          await authApi.googleLogin(data.session.access_token);
        } catch (caught) {
          if (caught.code === 'REGISTRATION_REQUIRED') {
            navigate('/registro?oauth=google', { replace: true });
            return;
          }
          throw caught;
        }

        announceAuthSessionChange();
        try {
          await clearSupabaseOAuthSession();
        } catch (cleanupError) {
          console.error('No se pudo limpiar la sesión temporal de Google.', cleanupError);
        }
        window.location.replace('/panel');
      } catch (caught) {
        setError(caught.message || 'No pudimos completar el acceso con Google.');
      }
    }

    finishGoogleSignIn();
  }, [navigate]);

  return (
    <main className="auth-page auth-oauth-result">
      <section className="auth-oauth-result__card" aria-live="polite">
        <span className="auth-eyebrow">ACCESO SEGURO</span>
        <h1>{error ? 'No pudimos iniciar sesión' : 'Verificando tu cuenta'}</h1>
        {error
          ? <><div className="auth-alert" role="alert">{error}</div><Link className="auth-primary" to="/ingresar">Volver a ingresar</Link></>
          : <p className="auth-lead">Estamos validando tu identidad con Google.</p>}
      </section>
      <AuthFooter compact />
    </main>
  );
}

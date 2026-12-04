import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthFooter from '../../components/auth/AuthFooter.jsx';
import { authApi } from '../../api/auth.api.js';
import { clearSupabaseOAuthSession, getSupabaseClient } from '../../services/supabaseAuth.js';

export default function GoogleAuthCallbackPage() {
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function finishGoogleSignIn() {
      try {
        const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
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

        await clearSupabaseOAuthSession();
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

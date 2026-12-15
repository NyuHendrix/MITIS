import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth.api.js';

export default function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState({ loading: true, error: '', confirmed: false });

  useEffect(() => {
    let active = true;
    if (!/^[\da-f]{64}$/i.test(token)) {
      setState({ loading: false, error: 'El enlace no es válido o ya venció.', confirmed: false });
      return undefined;
    }

    authApi.confirmEmail(token)
      .then(() => { if (active) setState({ loading: false, error: '', confirmed: true }); })
      .catch((error) => { if (active) setState({ loading: false, error: error.message, confirmed: false }); });
    return () => { active = false; };
  }, [token]);

  return (
    <main className="auth-page auth-oauth-result">
      <section className="auth-oauth-result__card">
        <span className="auth-eyebrow">Cuenta MITIS</span>
        <h1>{state.loading ? 'Confirmando correo…' : state.confirmed ? 'Correo confirmado' : 'No pudimos confirmar el correo'}</h1>
        {state.error && <p className="auth-alert" role="alert">{state.error}</p>}
        {state.confirmed && <p>Tu nuevo correo ya está asociado a tu cuenta.</p>}
        {!state.loading && <Link className="auth-primary" to="/login">Ir a iniciar sesión</Link>}
      </section>
    </main>
  );
}

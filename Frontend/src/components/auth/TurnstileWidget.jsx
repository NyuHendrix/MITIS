/**
 * @module src/components/auth/TurnstileWidget
 * @responsibility Renderiza el widget de Cloudflare Turnstile en el registro y entrega el token
 *   al formulario. Si VITE_TURNSTILE_SITE_KEY no está definido, no renderiza nada (solo dev/test).
 * @requirements RF-01, seguridad-authentication, Ley 8968
 */
import { useEffect, useRef } from 'react';
import env from '../../config/env.js';

const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadTurnstileScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Turnstile requiere un navegador.'));
  if (window.turnstile) return Promise.resolve(window.turnstile);

  return new Promise((resolve, reject) => {
    const onLoad = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error('Turnstile no quedó disponible.'));
    };
    const onError = () => reject(new Error('No se pudo cargar la verificación de Cloudflare.'));

    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', onLoad, { once: true });
      existing.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    document.head.appendChild(script);
  });
}

export default function TurnstileWidget({ action = 'register', onToken, onError }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const callbacksRef = useRef({ onToken, onError });
  const siteKey = env.turnstileSiteKey;

  useEffect(() => {
    callbacksRef.current = { onToken, onError };
  }, [onToken, onError]);

  useEffect(() => {
    if (!siteKey) {
      callbacksRef.current.onToken?.('');
      return undefined;
    }

    let active = true;
    loadTurnstileScript()
      .then((turnstile) => {
        if (!active || !containerRef.current) return;
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          language: 'es',
          callback: (token) => callbacksRef.current.onToken?.(token),
          'expired-callback': () => callbacksRef.current.onToken?.(''),
          'timeout-callback': () => callbacksRef.current.onToken?.(''),
          'error-callback': () => {
            callbacksRef.current.onToken?.('');
            callbacksRef.current.onError?.();
            return true;
          }
        });
      })
      .catch(() => {
        if (active) callbacksRef.current.onError?.();
      });

    return () => {
      active = false;
      const turnstile = window.turnstile;
      if (turnstile && widgetIdRef.current !== null) {
        try {
          turnstile.remove(widgetIdRef.current);
        } catch {
          // El widget ya no existe en el DOM; no hay nada que limpiar.
        }
      }
      widgetIdRef.current = null;
    };
  }, [action, siteKey]);

  if (!siteKey) return null;
  return (
    <div
      className="auth-turnstile cf-turnstile"
      ref={containerRef}
      data-sitekey={siteKey}
    />
  );
}

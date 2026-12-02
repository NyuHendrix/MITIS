/**
 * @module src/hooks/useSessionTimeout
 * @responsibility Aviso previo y cierre limpio según tiempo de sesión.
 *   La sesión opaca en cookie HttpOnly no es legible por JavaScript,
 *   por lo que se usa el tiempo de vida configurado en el backend (8h).
 * @requirements RF-02, RNF-01, RNF-06, seguridad-authentication
 */
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000; // 8 horas, coherente con backend

export default function useSessionTimeout() {
  const { logout, user } = useAuth();
  const [warning, setWarning] = useState(false);

  // Calcular expiración basada en el momento en que el componente se monta
  // (aproximación; la sesión real la controla el backend y la cookie)
  const expiresAt = useMemo(() => {
    if (!user) return null;
    return Date.now() + SESSION_LIFETIME_MS;
  }, [user]);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const warningTimer = setTimeout(() => setWarning(true), Math.max(0, expiresAt - Date.now() - 120000));
    const logoutTimer = setTimeout(logout, Math.max(0, expiresAt - Date.now()));
    return () => { clearTimeout(warningTimer); clearTimeout(logoutTimer); };
  }, [expiresAt, logout]);

  return { expiresAt, warning, dismissWarning: () => setWarning(false), logout };
}

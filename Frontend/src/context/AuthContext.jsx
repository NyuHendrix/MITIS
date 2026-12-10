/**
 * @module src/context/AuthContext
 * @responsibility Estado de sesión: usuario y rol en memoria, login/logout y expiración.
 *   La sesión opaca viaja en cookie HttpOnly; no se almacena token en JavaScript.
 * @requirements RF-02, RNF-01, RNF-06, seguridad-authentication
 */
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { authApi } from '../api/auth.api.js';
import { session } from '../utils/sessionStorage.js';
import { setSessionExpiredHandler } from '../api/httpClient.js';
import { normalizeRole } from '../utils/roles.js';

export const AuthContext = createContext(null);

function getResponseBody(response) {
  const body = response?.data ?? response;
  if (!body || typeof body !== 'object') {
    throw new Error('El backend devolvió una respuesta de autenticación inválida.');
  }
  return body;
}

function getResponseUser(response) {
  const body = getResponseBody(response);
  const user = body.user ?? body.usuario ?? body;
  if (!user || typeof user !== 'object') {
    throw new Error('El backend no devolvió un usuario válido.');
  }
  return { ...user, role: normalizeRole(user.role ?? user.rol) };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => session.getUser());
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    // Verificar sesión activa vía cookie HttpOnly (no hay token en sessionStorage)
    authApi.me()
      .then((response) => {
        const currentUser = getResponseUser(response);
        setUser(currentUser);
        session.setUser(currentUser);
      })
      .catch(() => { session.clear(); setUser(null); })
      .finally(() => setBooting(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const body = getResponseBody(await authApi.login({ email, password }));
    const currentUser = getResponseUser(body);
    // El backend establece la cookie HttpOnly automáticamente (withCredentials).
    // El access token en body es opcional para transición; no lo persistimos.
    session.setUser(currentUser);
    setUser(currentUser);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* la sesión local se cierra igual */ }
    session.clear();
    setUser(null);
  }, []);

  const setDemoRole = useCallback((role) => {
    if (!user) return;
    const updated = { ...user, role };
    session.setUser(updated);
    setUser(updated);
  }, [user]);

  const value = useMemo(() => ({
    user, role: user?.role, booting, login, logout, setDemoRole,
    isAuthenticated: Boolean(user)
  }), [user, booting, login, logout, setDemoRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
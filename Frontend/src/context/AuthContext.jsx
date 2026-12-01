/**
 * @module src/context/AuthContext
 * @responsibility Estado de sesión: usuario, rol, token en memoria con respaldo
 *   en sessionStorage, login/logout y expiración.
 * @requirements RF-02, RNF-01, RNF-06
 */
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { authApi } from '../api/auth.api.js';
import { session } from '../utils/sessionStorage.js';
import { setSessionExpiredHandler } from '../api/httpClient.js';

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
  return user;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => session.getUser());
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    const token = session.getToken();
    if (!token) { setBooting(false); return; }
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.exp && payload.exp * 1000 <= Date.now()) {
        session.clear();
        setUser(null);
        setBooting(false);
        return;
      }
    } catch {
      session.clear();
      setUser(null);
      setBooting(false);
      return;
    }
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
    if (typeof body.token !== 'string' || !body.token) {
      throw new Error('El backend no devolvió un token válido.');
    }
    session.setToken(body.token);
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
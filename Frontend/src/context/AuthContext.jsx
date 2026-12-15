/**
 * @module src/context/AuthContext
 * @responsibility Estado de sesión: usuario y rol en memoria, login/logout y expiración.
 *   La sesión opaca viaja en cookie HttpOnly; no se almacena token en JavaScript.
 * @requirements RF-02, RNF-01, RNF-06, seguridad-authentication
 */
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { authApi } from '../api/auth.api.js';
import { session } from '../utils/sessionStorage.js';
import { setSessionExpiredHandler } from '../api/httpClient.js';
import { normalizeRole } from '../utils/roles.js';
import { announceAuthSessionChange, subscribeToAuthSessionChanges } from '../utils/authSessionSync.js';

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
  const sessionGeneration = useRef(0);

  const refreshSession = useCallback(() => {
    const generation = ++sessionGeneration.current;
    return authApi.me()
      .then((response) => {
        if (generation !== sessionGeneration.current) return null;
        const currentUser = getResponseUser(response);
        setUser(currentUser);
        session.setUser(currentUser);
        return currentUser;
      })
      .catch((error) => {
        if (generation !== sessionGeneration.current) return null;
        if (error?.status === 401) {
          session.clear();
          setUser(null);
          return null;
        }
        throw error;
      });
  }, []);

  const handleUnauthorized = useCallback((error) => {
    const requestUrl = String(error?.config?.url || '');
    if (requestUrl.includes('/auth/me') || requestUrl.includes('/auth/logout')) return;
    refreshSession().catch((syncError) => {
      console.error('No se pudo confirmar la sesión después de una respuesta 401.', syncError);
    });
  }, [refreshSession]);

  useEffect(() => {
    setSessionExpiredHandler(handleUnauthorized);
    const refreshIfVisible = () => {
      if (document.visibilityState === 'hidden') return Promise.resolve(null);
      return refreshSession().catch((error) => {
        console.error('No se pudo sincronizar la sesión con el servidor.', error);
        return null;
      });
    };
    const unsubscribe = subscribeToAuthSessionChanges(refreshIfVisible);
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);

    refreshIfVisible().finally(() => setBooting(false));

    return () => {
      unsubscribe();
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      setSessionExpiredHandler(() => {});
    };
  }, [handleUnauthorized, refreshSession]);

  const login = useCallback(async (email, password) => {
    const body = getResponseBody(await authApi.login({ email, password }));
    const currentUser = getResponseUser(body);
    // El backend establece la cookie HttpOnly automáticamente (withCredentials).
    // El access token en body es opcional para transición; no lo persistimos.
    sessionGeneration.current += 1;
    session.setUser(currentUser);
    setUser(currentUser);
    announceAuthSessionChange();
    return currentUser;
  }, []);

  const register = useCallback(async (payload) => {
    const body = getResponseBody(await authApi.register(payload));
    const currentUser = getResponseUser(body);
    if (!currentUser.id) {
      throw new Error('El backend no devolvió la cuenta creada.');
    }
    sessionGeneration.current += 1;
    session.setUser(currentUser);
    setUser(currentUser);
    announceAuthSessionChange();
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    sessionGeneration.current += 1;
    session.clear();
    setUser(null);
    announceAuthSessionChange();
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const currentUser = getResponseUser(await authApi.updateProfile(payload));
    session.setUser(currentUser);
    setUser(currentUser);
    return currentUser;
  }, []);

  const value = useMemo(() => ({
    user, role: user?.role, booting, login, register, logout, updateProfile, refreshSession,
    isAuthenticated: Boolean(user)
  }), [user, booting, login, register, logout, updateProfile, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
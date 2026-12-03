/**
 * @module src/hooks/useTheme
 * @responsibility Hook reutilizable para leer, escribir y sincronizar el tema oscuro/claro.
 */
import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'mitis-theme';
const THEME_LIGHT = 'Claro';
const THEME_DARK = 'Noche del perezoso';

function getInitialTheme() {
  if (typeof window === 'undefined') return THEME_LIGHT;
  try {
    return localStorage.getItem(STORAGE_KEY) || THEME_LIGHT;
  } catch {
    return THEME_LIGHT;
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  const isDark = theme === THEME_DARK;

  const setDarkMode = useCallback((value) => {
    const next = value ? THEME_DARK : THEME_LIGHT;
    setTheme(next);
    document.documentElement.classList.toggle('dark', value);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // El navegador puede bloquear storage; la preferencia permanece en memoria.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  // Sincronizar con cambios desde otras pestañas/ventanas
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue || THEME_LIGHT;
        setTheme(next);
        document.documentElement.classList.toggle('dark', next === THEME_DARK);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { theme, isDark, setDarkMode, toggleTheme };
}

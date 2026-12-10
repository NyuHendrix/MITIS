import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'mitis-accessibility';
const MIN_FONT_SCALE = 90;
const MAX_FONT_SCALE = 150;
const FONT_STEP = 10;

export const DEFAULT_ACCESSIBILITY_PREFERENCES = {
  fontScale: 100,
  highContrast: false,
  grayscale: false,
  underlineLinks: false,
  readableFont: false,
  reduceMotion: false
};

const AccessibilityContext = createContext(null);

function getInitialPreferences() {
  const systemReduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') {
      return { ...DEFAULT_ACCESSIBILITY_PREFERENCES, reduceMotion: systemReduceMotion };
    }
    return {
      fontScale: Number.isFinite(saved.fontScale)
        ? Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, saved.fontScale))
        : 100,
      highContrast: Boolean(saved.highContrast),
      grayscale: Boolean(saved.grayscale),
      underlineLinks: Boolean(saved.underlineLinks),
      readableFont: Boolean(saved.readableFont),
      reduceMotion: typeof saved.reduceMotion === 'boolean' ? saved.reduceMotion : systemReduceMotion
    };
  } catch {
    return { ...DEFAULT_ACCESSIBILITY_PREFERENCES, reduceMotion: systemReduceMotion };
  }
}

export function AccessibilityProvider({ children }) {
  const [preferences, setPreferences] = useState(getInitialPreferences);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${preferences.fontScale}%`;
    root.classList.toggle('a11y-high-contrast', preferences.highContrast);
    root.classList.toggle('a11y-grayscale', preferences.grayscale);
    root.classList.toggle('a11y-underline-links', preferences.underlineLinks);
    root.classList.toggle('a11y-readable-font', preferences.readableFont);
    root.classList.toggle('a11y-reduce-motion', preferences.reduceMotion);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Las preferencias permanecen activas aunque storage esté bloqueado.
    }
  }, [preferences]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const saved = JSON.parse(event.newValue);
        setPreferences((current) => ({ ...current, ...saved }));
      } catch {
        // Ignora valores externos mal formados.
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const togglePreference = useCallback((key) => {
    if (!(key in DEFAULT_ACCESSIBILITY_PREFERENCES) || key === 'fontScale') return;
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  }, []);

  const changeFontScale = useCallback((delta) => {
    setPreferences((current) => ({
      ...current,
      fontScale: Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, current.fontScale + delta))
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_ACCESSIBILITY_PREFERENCES });
  }, []);

  const value = useMemo(() => ({
    preferences,
    togglePreference,
    decreaseFontSize: () => changeFontScale(-FONT_STEP),
    increaseFontSize: () => changeFontScale(FONT_STEP),
    resetPreferences,
    canDecreaseFont: preferences.fontScale > MIN_FONT_SCALE,
    canIncreaseFont: preferences.fontScale < MAX_FONT_SCALE
  }), [preferences, togglePreference, changeFontScale, resetPreferences]);

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility debe usarse dentro de AccessibilityProvider');
  return context;
}

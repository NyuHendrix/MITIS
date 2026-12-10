import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/index.js';

export const LANGUAGES = [
  { code: 'es', label: 'Español', shortLabel: 'ES', htmlLang: 'es-CR', direction: 'ltr' },
  { code: 'en', label: 'English', shortLabel: 'EN', htmlLang: 'en', direction: 'ltr' },
  { code: 'fr', label: 'Français', shortLabel: 'FR', htmlLang: 'fr', direction: 'ltr' },
  { code: 'zh', label: '中文', shortLabel: '中文', htmlLang: 'zh', direction: 'ltr' },
  { code: 'pt', label: 'Português', shortLabel: 'PT', htmlLang: 'pt', direction: 'ltr' },
  { code: 'ar', label: 'العربية', shortLabel: 'ع', htmlLang: 'ar', direction: 'rtl' }
];

const STORAGE_KEY = 'mitis-language';
const LocaleContext = createContext(null);

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((language) => language.code === saved)) return saved;
  } catch {
    // La preferencia funciona en memoria cuando el navegador bloquea storage.
  }

  const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
  const detected = browserLanguages
    .map((language) => language?.toLowerCase().split('-')[0])
    .find((language) => LANGUAGES.some((option) => option.code === language));
  return detected || 'es';
}

function getMessage(locale, path) {
  return path.split('.').reduce((message, key) => message?.[key], translations[locale]);
}

function interpolate(message, values) {
  if (typeof message !== 'string' || !values) return message;
  return message.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}

export function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(getInitialLanguage);
  const language = LANGUAGES.find((option) => option.code === locale) || LANGUAGES[0];

  const changeLanguage = useCallback((nextLocale) => {
    if (!LANGUAGES.some((option) => option.code === nextLocale)) return;
    setLocale(nextLocale);
    try {
      localStorage.setItem(STORAGE_KEY, nextLocale);
    } catch {
      // El idioma seleccionado permanece activo durante esta sesión.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language.htmlLang;
    document.documentElement.dir = language.direction;
    document.title = translations[locale].meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', translations[locale].meta.description);
  }, [language, locale]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY && LANGUAGES.some((option) => option.code === event.newValue)) {
        setLocale(event.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const t = useCallback((path, values) => {
    const message = getMessage(locale, path) ?? getMessage('es', path);
    return interpolate(message ?? path, values);
  }, [locale]);

  const value = useMemo(() => ({
    locale,
    language,
    languages: LANGUAGES,
    direction: language.direction,
    changeLanguage,
    t
  }), [locale, language, changeLanguage, t]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale debe usarse dentro de LocaleProvider');
  return context;
}

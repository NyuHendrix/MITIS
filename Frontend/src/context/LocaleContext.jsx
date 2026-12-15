import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/index.js';
import { canonicalizeInterfaceText, translateInterfaceText } from '../i18n/interfaceTranslations.js';
import { useAuth } from './AuthContext.jsx';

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
const originalTextByNode = new WeakMap();
const originalAttributesByNode = new WeakMap();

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
  const { user } = useAuth();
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
    if (LANGUAGES.some((option) => option.code === user?.locale)) {
      setLocale(user.locale);
      try {
        localStorage.setItem(STORAGE_KEY, user.locale);
      } catch {
        // El idioma permanece en memoria cuando storage no está disponible.
      }
    }
  }, [user?.id, user?.locale]);

  useEffect(() => {
    document.documentElement.lang = language.htmlLang;
    document.documentElement.dir = language.direction;
    document.title = translations[locale].meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', translations[locale].meta.description);

    const attributes = ['aria-label', 'title', 'placeholder', 'alt'];

    const translateNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const current = node.textContent;
        if (!originalTextByNode.has(node)) {
          originalTextByNode.set(node, canonicalizeInterfaceText(current));
        } else {
          const canonical = canonicalizeInterfaceText(current);
          if (canonical !== current) {
            originalTextByNode.set(node, canonical);
          } else if (current !== translateInterfaceText(originalTextByNode.get(node), locale)) {
            originalTextByNode.set(node, current);
          }
        }
        const source = canonicalizeInterfaceText(originalTextByNode.get(node));
        const nextText = locale === 'es' ? source : translateInterfaceText(source, locale);
        if (node.textContent !== nextText) node.textContent = nextText;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      attributes.forEach((attribute) => {
        if (!node.hasAttribute(attribute)) return;
        const originals = originalAttributesByNode.get(node) || {};
        if (!(attribute in originals)) originals[attribute] = node.getAttribute(attribute);
        originalAttributesByNode.set(node, originals);
        const source = originals[attribute];
        const nextAttribute = locale === 'es' ? source : translateInterfaceText(source, locale);
        if (node.getAttribute(attribute) !== nextAttribute) node.setAttribute(attribute, nextAttribute);
      });
      node.childNodes.forEach(translateNode);
    };

    translateNode(document.body);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => translateNode(node));
        if (mutation.type === 'characterData') translateNode(mutation.target);
        if (mutation.type === 'attributes') {
          const element = mutation.target;
          if (element.nodeType === Node.ELEMENT_NODE) translateNode(element);
        }
      });
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributes
    });

    return () => observer.disconnect();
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

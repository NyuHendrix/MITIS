import { Languages } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';

export default function LanguageSwitcher({ className = '' }) {
  const { locale, language, languages, changeLanguage, t } = useLocale();

  return (
    <div className={`language-switcher ${className}`.trim()}>
      <Languages size={18} aria-hidden="true" />
      <span className="language-switcher__current" aria-hidden="true">{language.shortLabel}</span>
      <select
        className="language-switcher__select"
        value={locale}
        onChange={(event) => changeLanguage(event.target.value)}
        aria-label={t('language.select')}
        title={t('language.select')}
      >
        {languages.map((option) => (
          <option key={option.code} value={option.code} lang={option.htmlLang}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="sr-only" role="status" aria-live="polite">
        {t('language.current', { language: language.label })}
      </span>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Accessibility, RotateCcw, X } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { useLocale } from '../../context/LocaleContext.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

export default function AccessibilityPanel() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const { preferences, togglePreference, decreaseFontSize, increaseFontSize, resetPreferences, canDecreaseFont, canIncreaseFont } = useAccessibility();
  const { t } = useLocale();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.querySelector('button')?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const options = [
    ['highContrast', 'accessibility.highContrast', 'accessibility.highContrastHelp'],
    ['grayscale', 'accessibility.grayscale', 'accessibility.grayscaleHelp'],
    ['underlineLinks', 'accessibility.underlineLinks', 'accessibility.underlineLinksHelp'],
    ['readableFont', 'accessibility.readableFont', 'accessibility.readableFontHelp'],
    ['reduceMotion', 'accessibility.reduceMotion', 'accessibility.reduceMotionHelp']
  ];

  return (
    <div className="a11y-menu">
      <button
        type="button"
        className="a11y-menu__trigger"
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label={open ? t('accessibility.close') : t('accessibility.open')}
        onClick={() => setOpen((current) => !current)}
      >
        <Accessibility size={20} aria-hidden="true" />
      </button>
      {open && (
        <aside id="a11y-panel" ref={panelRef} className="a11y-menu__panel" aria-label={t('accessibility.title')}>
          <div className="a11y-menu__header">
            <div>
              <h2>{t('accessibility.title')}</h2>
              <p>{t('accessibility.description')}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('accessibility.close')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="a11y-menu__language">
            <LanguageSwitcher />
          </div>
          <div className="a11y-menu__font">
            <span>{t('accessibility.textSize')}</span>
            <div>
              <button type="button" disabled={!canDecreaseFont} onClick={decreaseFontSize} aria-label={t('accessibility.decrease')}>A-</button>
              <strong>{t('accessibility.currentSize', { size: preferences.fontScale })}</strong>
              <button type="button" disabled={!canIncreaseFont} onClick={increaseFontSize} aria-label={t('accessibility.increase')}>A+</button>
            </div>
          </div>
          {options.map(([key, labelPath, helpPath]) => (
            <label className="a11y-menu__option" key={key}>
              <span>
                <strong>{t(labelPath)}</strong>
                <small>{t(helpPath)}</small>
              </span>
              <input type="checkbox" checked={preferences[key]} onChange={() => togglePreference(key)} />
              <span className="a11y-menu__status">{preferences[key] ? t('accessibility.enabled') : t('accessibility.disabled')}</span>
            </label>
          ))}
          <button type="button" className="a11y-menu__reset" onClick={resetPreferences}>
            <RotateCcw size={16} aria-hidden="true" />
            {t('accessibility.reset')}
          </button>
        </aside>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Accessibility, RotateCcw, X } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { useLocale } from '../../context/LocaleContext.jsx';
import { useTheme } from '../../hooks/useTheme.js';
import AnimatedList from '../AnimatedList.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';

export default function AccessibilityPanel() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const { preferences, togglePreference, decreaseFontSize, increaseFontSize, resetPreferences, canDecreaseFont, canIncreaseFont } = useAccessibility();
  const { t } = useLocale();
  const { isDark } = useTheme();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.querySelector('button')?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const preferenceKeys = [
    ['highContrast', 'accessibility.highContrast', 'accessibility.highContrastHelp'],
    ['grayscale', 'accessibility.grayscale', 'accessibility.grayscaleHelp'],
    ['underlineLinks', 'accessibility.underlineLinks', 'accessibility.underlineLinksHelp'],
    ['readableFont', 'accessibility.readableFont', 'accessibility.readableFontHelp'],
    ['reduceMotion', 'accessibility.reduceMotion', 'accessibility.reduceMotionHelp']
  ];
  const options = preferenceKeys.map(([id, labelPath, helpPath]) => ({
    id,
    title: t(labelPath),
    description: t(helpPath),
    meta: preferences[id] ? t('accessibility.enabled') : t('accessibility.disabled')
  }));
  const selectedIndexes = preferenceKeys.reduce((selected, [key], index) => {
    if (preferences[key]) selected.push(index);
    return selected;
  }, []);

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
          <AnimatedList
            className="a11y-menu__list"
            items={options}
            selectedIndexes={selectedIndexes}
            multiSelect
            initialSelectedIndex={0}
            selectOnHover={false}
            onItemSelect={(item) => togglePreference(item.id)}
            theme={isDark ? 'dark' : 'light'}
            animation={preferences.reduceMotion ? 'none' : 'slide'}
            showGradients={false}
            displayScrollbar={false}
            frame={false}
            width="100%"
            maxHeight={300}
            gap={6}
            radius={12}
            renderItem={(item, _index, enabled) => (
              <>
                <span className="animated-list__text">
                  <span className="animated-list__title">{item.title}</span>
                  <span className="animated-list__description">{item.description}</span>
                </span>
                <span className={`a11y-menu__switch${enabled ? ' is-on' : ''}`} aria-hidden="true">
                  <span />
                </span>
                <span className="sr-only">{item.meta}</span>
              </>
            )}
          />
          <button type="button" className="a11y-menu__reset" onClick={resetPreferences}>
            <RotateCcw size={16} aria-hidden="true" />
            {t('accessibility.reset')}
          </button>
        </aside>
      )}
    </div>
  );
}

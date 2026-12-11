import { describe, expect, it } from 'vitest';
import { canonicalizeInterfaceText, translateInterfaceText } from '../../i18n/interfaceTranslations.js';
import { translations } from '../../i18n/index.js';

describe('interface translations', () => {
  it('localizes common interface labels', () => {
    expect(translateInterfaceText('Panel', 'en')).toBe('Dashboard');
    expect(translateInterfaceText('Cargar CSV', 'fr')).toBe('Importer CSV');
    expect(translateInterfaceText('Cerrar sesión', 'pt')).toBe('Sair');
    expect(translateInterfaceText('Privacidad', 'zh')).toBe('隐私');
    expect(translateInterfaceText('Configuración', 'ar')).toBe('الإعدادات');
  });

  it('provides complete locale metadata instead of falling back to Spanish', () => {
    expect(translations.zh.language.select).toBe('选择语言');
    expect(translations.pt.language.select).toBe('Selecionar idioma');
    expect(translations.ar.language.select).toBe('اختيار اللغة');
  });

  it('recognizes a previously translated text as the same source phrase', () => {
    expect(canonicalizeInterfaceText('Dashboard')).toBe('Panel');
    expect(canonicalizeInterfaceText('Paramètres')).toBe('Configuración');
    expect(canonicalizeInterfaceText('الإعدادات')).toBe('Configuración');
  });
});

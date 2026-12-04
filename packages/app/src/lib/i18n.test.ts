import { describe, expect, it } from 'vitest';
import { isLanguage, localeFor, translate } from './i18n';

describe('i18n', () => {
  it('traduce claves con placeholders', () => {
    expect(translate('es', 'app.cycle', { cycle: 7 })).toBe('Ciclo 7');
    expect(translate('en', 'app.cycle', { cycle: 7 })).toBe('Cycle 7');
    expect(translate('en', 'editor.characters', { count: 42 })).toBe('42 characters');
  });

  it('valida y normaliza el idioma', () => {
    expect(isLanguage('es')).toBe(true);
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(localeFor('es')).toBe('es-AR');
    expect(localeFor('en')).toBe('en-US');
  });
});

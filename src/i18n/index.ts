import { CORE_TRANSLATIONS } from './localesCore';
import { MORE_TRANSLATIONS } from './localesMore';
import { LOCALE_OPTIONS, LocaleCode, TranslationDict } from './types';

export { LOCALE_OPTIONS };
export type { LocaleCode, TranslationDict };

const LOCALE_STORAGE_KEY = 'donguri_panic_locale';

export const TRANSLATIONS: Record<LocaleCode, TranslationDict> = {
  ...CORE_TRANSLATIONS,
  ...MORE_TRANSLATIONS,
};

export function isValidLocale(value: string | null | undefined): value is LocaleCode {
  return Boolean(value && value in TRANSLATIONS);
}

export function loadSavedLocale(): LocaleCode {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'ja';
}

export function saveLocale(locale: LocaleCode): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

export function getTranslations(locale: LocaleCode): TranslationDict {
  return TRANSLATIONS[locale] ?? TRANSLATIONS.ja;
}

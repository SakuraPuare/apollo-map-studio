import { useCallback } from 'react';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next, useTranslation as useI18nextTranslation } from 'react-i18next';
import { en, zhCN, type TranslationKey } from './messages';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale, type TranslationParams } from './types';

export { LOCALE_LABELS, SUPPORTED_LOCALES, DEFAULT_LOCALE } from './types';
export type { Locale, TranslationParams } from './types';
export type { TranslationKey } from './messages';

const LOCALE_STORAGE_KEY = 'apollo-map-studio:locale';

function normalizeLocale(value: string | undefined): Locale {
  return value?.toLowerCase().startsWith('zh') ? 'zh-CN' : DEFAULT_LOCALE;
}

function syncDocumentLocale(locale: Locale): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = locale;
  }
}

function syncDesktopLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  const bridge = window.apolloMapStudio as
    { setLocale?: (next: string) => Promise<void> | void } | undefined;
  void bridge?.setLocale?.(locale);
}

void i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      'zh-CN': { translation: zhCN },
    },
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    load: 'currentOnly',
    keySeparator: false,
    nsSeparator: false,
    interpolation: {
      escapeValue: false,
      prefix: '{',
      suffix: '}',
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LOCALE_STORAGE_KEY,
      caches: ['localStorage'],
      convertDetectedLanguage: (language) => normalizeLocale(language),
    },
    initAsync: false,
    react: {
      useSuspense: false,
    },
  });

i18next.on('languageChanged', (language) => {
  const locale = normalizeLocale(language);
  syncDocumentLocale(locale);
  syncDesktopLocale(locale);
});

syncDocumentLocale(getLocale());
syncDesktopLocale(getLocale());

export type TranslateFn = (key: TranslationKey, params?: TranslationParams) => string;

/** Translate outside React. Components should call `useTranslation()` to subscribe. */
export const t: TranslateFn = (key, params) =>
  (params ? i18next.t(key, params) : i18next.t(key)) as string;

export function translate(locale: Locale, key: TranslationKey, params?: TranslationParams): string {
  const translator = i18next.getFixedT(locale);
  return (params ? translator(key, params) : translator(key)) as string;
}

export function getLocale(): Locale {
  return normalizeLocale(i18next.resolvedLanguage ?? i18next.language);
}

export function setLocale(locale: Locale): void {
  if (!(SUPPORTED_LOCALES as readonly string[]).includes(locale)) return;
  void i18next.changeLanguage(locale);
}

export function useTranslation(): {
  t: TranslateFn;
  locale: Locale;
  setLocale: (locale: Locale) => void;
} {
  const { t: i18nextT, i18n } = useI18nextTranslation();
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const translateKey = useCallback<TranslateFn>(
    (key, params) => (params ? i18nextT(key, params) : i18nextT(key)) as string,
    [i18nextT],
  );
  return { t: translateKey, locale, setLocale };
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(getLocale(), options).format(value);
}

export function formatDateTime(value: number | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString(getLocale(), options);
}

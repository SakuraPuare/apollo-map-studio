import { create } from 'zustand';
import { getCatalog, type TranslationKey } from './messages';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale, type TranslationParams } from './types';

export { LOCALE_LABELS, SUPPORTED_LOCALES, DEFAULT_LOCALE } from './types';
export type { Locale, TranslationParams } from './types';
export type { TranslationKey } from './messages';

const LOCALE_STORAGE_KEY = 'apollo-map-studio:locale';

function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

function readStoredLocale(): Locale | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

function persistLocale(locale: Locale): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* storage unavailable (private mode / SSR) */
  }
}

function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE;
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const language of languages) {
    if (typeof language === 'string' && language.toLowerCase().startsWith('zh')) {
      return 'zh-CN';
    }
  }
  return DEFAULT_LOCALE;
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

let activeLocale: Locale = readStoredLocale() ?? detectBrowserLocale();

interface I18nStore {
  locale: Locale;
  setLocale(locale: Locale): void;
}

export const useI18nStore = create<I18nStore>((set) => ({
  locale: activeLocale,
  setLocale(locale) {
    if (!isLocale(locale)) return;
    activeLocale = locale;
    persistLocale(locale);
    syncDocumentLocale(locale);
    syncDesktopLocale(locale);
    set({ locale });
  },
}));

useI18nStore.subscribe((state) => {
  activeLocale = state.locale;
  syncDocumentLocale(state.locale);
  syncDesktopLocale(state.locale);
});

syncDocumentLocale(activeLocale);
syncDesktopLocale(activeLocale);

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function translate(locale: Locale, key: TranslationKey, params?: TranslationParams): string {
  const catalog = getCatalog(locale);
  const template = catalog[key] ?? getCatalog(DEFAULT_LOCALE)[key] ?? key;
  return interpolate(template, params);
}

/** Translate outside React. Components should call `useTranslation()` to subscribe. */
export function t(key: TranslationKey, params?: TranslationParams): string {
  return translate(activeLocale, key, params);
}

export function getLocale(): Locale {
  return activeLocale;
}

export function setLocale(locale: Locale): void {
  useI18nStore.getState().setLocale(locale);
}

export function useTranslation() {
  const locale = useI18nStore((s) => s.locale);
  return { t, locale, setLocale };
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(activeLocale, options).format(value);
}

export function formatDateTime(value: number | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString(activeLocale, options);
}

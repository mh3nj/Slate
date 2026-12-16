import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { storage } from '../storage';
import {
  getLocaleMeta,
  isRtlLocale,
  LOCALES,
  translate,
  translateKnownMessage,
  translateOpt,
  type Locale,
  type LocaleMeta,
  type TranslationKey,
  type TranslationVars,
} from './core';

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  meta: LocaleMeta;
  isRtl: boolean;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
  tOpt: (prefix: string, id: string, fallback?: string) => string;
  tMsg: (message: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function applyDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.lang = locale;
  html.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  document.title = translate(locale, 'meta.title');
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => storage.loadLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storage.saveLocale(next);
    applyDocumentLocale(next);
  }, []);

  useEffect(() => {
    applyDocumentLocale(locale);
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const meta = getLocaleMeta(locale);
    const isRtl = meta.dir === 'rtl';
    return {
      locale,
      setLocale,
      meta,
      isRtl,
      t: (key, vars) => translate(locale, key, vars),
      tOpt: (prefix, id, fallback) => translateOpt(locale, prefix, id, fallback),
      tMsg: (message) => translateKnownMessage(locale, message),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}

export { LOCALES, type Locale, type LocaleMeta, type TranslationKey };

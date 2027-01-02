import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LOCALES, type Locale } from './types';
import { UI_STRINGS, type UiDictionary } from './uiStrings';

const LOCALE_STORAGE_KEY = 'apl_locale_v1';

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: UiDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'ua',
  setLocale: () => undefined,
  t: UI_STRINGS.ua,
});

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'ua';
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'ua' || raw === 'en' || raw === 'ru') return raw;
  } catch {
    // ignore storage errors
  }
  return 'ua';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    const meta = LOCALES.find((l) => l.id === locale);
    if (meta && typeof document !== 'undefined') {
      document.documentElement.lang = meta.htmlLang;
    }
  }, [locale]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: UI_STRINGS[locale],
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export { LOCALES, type Locale };
export * from './catalogLocalizer';
export {
  ACQUISITION_LABELS,
  ELEMENT_LABELS,
  MODE_LABELS,
  ROLE_LABELS,
  summarizeStatBlock,
} from './uiStrings';

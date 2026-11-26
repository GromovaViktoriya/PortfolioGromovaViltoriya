import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { storage } from '../lib/storage';
import { detectLocale, type Locale } from './detectLocale';
import { ru, type Dict } from './ru';
import { en } from './en';

const KEY = 'vg.locale';
const DICTS: Record<Locale, Dict> = { ru, en };

interface LocaleValue { locale: Locale; setLocale: (l: Locale) => void; t: Dict }

const LocaleContext = createContext<LocaleValue | null>(null);

export const LocaleProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setState] = useState<Locale>(() => detectLocale(storage.get(KEY), navigator.language ?? ''));

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    storage.set(KEY, l);
    setState(l);
  }, []);

  const value = useMemo(() => ({ locale, setLocale, t: DICTS[locale] }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export const useLocale = (): LocaleValue => {
  const v = useContext(LocaleContext);
  if (!v) throw new Error('useLocale must be used inside <LocaleProvider>');
  return v;
};

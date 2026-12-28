import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PreferencesContext, type Language, type Theme } from '../preferences-context';
import { en } from './en';
import { ru } from './ru';

const messages = { en, ru } as const;
const getSaved = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => { try { const val = localStorage.getItem(key) as T; return allowed.includes(val) ? val : fallback; } catch { return fallback; } };
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => getSaved('wbt-language', ['en', 'ru'], navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en'));
  const [theme, setThemeState] = useState<Theme>(() => getSaved('wbt-theme', ['modern', 'retro'], 'modern'));
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dataset.theme = theme; }, [lang, theme]);
  const setLang = (value: Language) => { setLangState(value); try { localStorage.setItem('wbt-language', value); } catch { /* storage may be disabled */ } };
  const setTheme = (value: Theme) => { setThemeState(value); document.documentElement.dataset.theme = value; try { localStorage.setItem('wbt-theme', value); } catch { /* storage may be disabled */ } };
  const value = useMemo(() => {
    const plural = new Intl.PluralRules(lang);
    const t = messages[lang];
    return {
      lang,
      theme,
      t,
      setLang,
      setTheme,
      date: (v: string) => new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(v)),
      number: (v: number) => new Intl.NumberFormat(lang).format(v),
      itemCount: (v: number) => {
        const category = plural.select(v);
        return category === 'one' ? t.itemCountOne : category === 'few' ? t.itemCountFew : t.itemCountMany;
      },
    };
  }, [lang, theme]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

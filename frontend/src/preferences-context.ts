import { createContext } from 'react';
import type { Messages } from './i18n/en';

export type { Messages };
export type Language = 'en' | 'ru';
export type Theme = 'modern' | 'retro';
export type ContextValue = { lang: Language; theme: Theme; t: Messages; setLang: (lang: Language) => void; setTheme: (theme: Theme) => void; date: (value: string) => string; number: (value: number) => string; itemCount: (value: number) => string };
export const PreferencesContext = createContext<ContextValue | null>(null);

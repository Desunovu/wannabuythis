import { createContext } from 'react';

export type Language = 'en' | 'ru';
export type Theme = 'modern' | 'retro';
export type Messages = { [Key in keyof typeof import('./i18n').messages.en]: typeof import('./i18n').messages.en[Key] extends readonly string[] ? readonly string[] : string };
export type ContextValue = { lang: Language; theme: Theme; t: Messages; setLang: (lang: Language) => void; setTheme: (theme: Theme) => void; date: (value: string) => string; number: (value: number) => string };
export const PreferencesContext = createContext<ContextValue | null>(null);

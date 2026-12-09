import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { PreferencesProvider } from './i18n';
import { usePreferences } from './usePreferences';

function PreferenceControls() {
  const { lang, theme, t, setLang, setTheme, date, number } = usePreferences();
  return <div><span>{t.login}</span><span>{date('2024-01-02T00:00:00Z')}</span><span>{number(1234.5)}</span><button onClick={() => setLang('ru')}>Русский</button><button onClick={() => setTheme('retro')}>Retro</button><output>{lang}/{theme}</output></div>;
}

describe('preferences', () => {
  beforeEach(() => { localStorage.clear(); document.documentElement.dataset.theme = 'modern'; });
  it('switches and persists language and theme', () => {
    render(<PreferencesProvider><PreferenceControls /></PreferencesProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Русский' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retro' }));
    expect(screen.getByText('Войти')).toBeInTheDocument();
    expect(screen.getByText('ru/retro')).toBeInTheDocument();
    expect(localStorage.getItem('wbt-language')).toBe('ru');
    expect(localStorage.getItem('wbt-theme')).toBe('retro');
    expect(document.documentElement.dataset.theme).toBe('retro');
  });
});

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { PreferencesProvider } from './i18n';
import { usePreferences } from './usePreferences';

function PreferenceControls() {
  const { lang, theme, t, setLang, setTheme, date, number, itemCount } = usePreferences();
  return <div><span>{t.login}</span><span>{date('2024-01-02T00:00:00Z')}</span><span>{number(1234.5)}</span><span data-testid="counts">{[0, 1, 2, 5, 11, 21, 22, 25].map((n) => `${n} ${itemCount(n)}`).join('|')}</span><button onClick={() => setLang('ru')}>Русский</button><button onClick={() => setTheme('retro')}>Retro</button><output>{lang}/{theme}</output></div>;
}

describe('preferences', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); document.documentElement.dataset.theme = 'modern'; });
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
  it('pluralizes item counts for en and ru', () => {
    localStorage.setItem('wbt-language', 'en');
    render(<PreferencesProvider><PreferenceControls /></PreferencesProvider>);
    expect(screen.getByTestId('counts')).toHaveTextContent('0 items|1 item|2 items|5 items|11 items|21 items|22 items|25 items');
    fireEvent.click(screen.getByRole('button', { name: 'Русский' }));
    expect(screen.getByTestId('counts')).toHaveTextContent('0 желаний|1 желание|2 желания|5 желаний|11 желаний|21 желание|22 желания|25 желаний');
  });
});

import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { usePreferences } from '../usePreferences';
import { useSession } from './useSession';

export function Shell({ children }: { children: ReactNode }) {
  const { session, loading, setSession } = useSession();
  const { lang, theme, t, setLang, setTheme } = usePreferences();
  const navigate = useNavigate();
  const signOut = async () => {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {
      /* local sign-out still completes */
    }
    setSession(null);
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">w.</span>
          <span>{t.brand}</span>
        </Link>
        <div className="topbar-actions">
          <div className="settings-pill" aria-label={t.language}>
            <button
              className={`setting-button ${lang === 'en' ? 'selected' : ''}`}
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
            >
              EN
            </button>
            <button
              className={`setting-button ${lang === 'ru' ? 'selected' : ''}`}
              onClick={() => setLang('ru')}
              aria-pressed={lang === 'ru'}
            >
              РУ
            </button>
          </div>
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === 'modern' ? 'retro' : 'modern')}
            aria-label={`${t.theme}: ${theme === 'modern' ? t.modern : t.retro}`}
            title={t.theme}
          >
            {theme === 'modern' ? '▧' : '✦'}
            <span>{theme === 'modern' ? t.modern : t.retro}</span>
          </button>
          {loading ? (
            <span className="loading-dot" aria-label={t.loading} />
          ) : session ? (
            <>
              {session.user.is_superuser && (
                <Link className="text-button admin-shortcut" to="/admin">
                  {t.admin}
                </Link>
              )}
              <Link className="avatar-link" to="/profile" title={t.profile}>
                {session.user.username.slice(0, 1).toUpperCase()}
              </Link>
              <button className="text-button" onClick={() => void signOut()}>
                {t.signOut}
              </button>
            </>
          ) : (
            <Link className="text-button" to="/auth">
              {t.login}
            </Link>
          )}
        </div>
      </header>
      <main className="main-content">{children}</main>
      <footer className="footer">
        <span>
          {t.footer} <span className="heart">♥</span>
        </span>
        <span>© WannaBuyThis</span>
      </footer>
    </div>
  );
}

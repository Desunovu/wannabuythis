import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../api/endpoints';
import { usePreferences } from '../usePreferences';
import { useSession } from './useSession';

export function Shell({ children }: { children: ReactNode }) {
  const { session, loading, setSession } = useSession();
  const { lang, theme, t, setLang, setTheme } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState({ open: false, path: location.pathname });
  if (menu.path !== location.pathname) setMenu({ open: false, path: location.pathname });
  const menuOpen = menu.open;
  const setMenuOpen = (open: boolean) => setMenu({ open, path: location.pathname });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenu((prev) => ({ ...prev, open: false }));
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const signOut = async () => {
    setMenuOpen(false);
    try {
      await logout();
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
        <div className="topbar-menu" ref={menuRef}>
          <button
            ref={triggerRef}
            type="button"
            className="menu-trigger"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? 'header-menu' : undefined}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span>{t.menu}</span>
            <span className="menu-trigger-icon" aria-hidden="true">☰</span>
          </button>
          {menuOpen && (
            <div className="header-menu" id="header-menu">
              <div className="header-menu-row">
                <div className="settings-pill" role="group" aria-label={t.language}>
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
              </div>
              <div className="header-menu-row header-menu-account">
                {loading ? (
                  <span className="loading-dot" aria-label={t.loading} />
                ) : session ? (
                  <>
                    <span className="menu-user">{session.user.username}</span>
                    <Link className="menu-item" to="/profile" onClick={() => setMenuOpen(false)}>
                      {t.profile}
                    </Link>
                    {session.user.is_superuser && (
                      <Link className="menu-item" to="/admin" onClick={() => setMenuOpen(false)}>
                        {t.admin}
                      </Link>
                    )}
                    <button className="menu-item" onClick={() => void signOut()}>
                      {t.signOut}
                    </button>
                  </>
                ) : (
                  <Link className="menu-item" to="/auth" onClick={() => setMenuOpen(false)}>
                    {t.login}
                  </Link>
                )}
              </div>
            </div>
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

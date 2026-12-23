import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  errorMessage,
  form,
  rememberSession,
  request,
  setAccessToken,
  type AccessToken,
  type User,
} from '../../api/client';
import { Field, Notice } from '../../components/ui';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';

export function AuthPage() {
  const { t } = usePreferences();
  const { setSession } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>(
    new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    const data = new FormData(event.currentTarget);
    const username = String(data.get('username') || '');
    const password = String(data.get('password') || '');
    try {
      if (mode === 'register') {
        await request('/auth/register', {
          method: 'POST',
          body: form({ username, email: String(data.get('email') || ''), password }),
        });
        setInfo(t.activationSent);
        navigate(`/activate?username=${encodeURIComponent(username)}`);
      } else {
        const pair = await request<AccessToken>('/auth/login', {
          method: 'POST',
          body: form({ username, password, grant_type: 'password' }),
        });
        setAccessToken(pair.access_token);
        rememberSession();
        const user = await request<User>('/users/me');
        setSession({ user, accessToken: pair.access_token });
        navigate('/');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-aside">
        <span className="eyebrow">{t.brand}</span>
        <div className="auth-aside-art">✿</div>
        <h2>{t.tagline}</h2>
        <p>{t.nextFavorite}</p>
      </div>
      <section className="form-card auth-card">
        <p className="eyebrow">{mode === 'login' ? t.welcomeBack : t.startList}</p>
        <h1>{mode === 'login' ? t.login : t.register}</h1>
        <div className="tab-switch">
          <button
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            {t.login}
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            {t.register}
          </button>
        </div>
        <form className="form-stack" onSubmit={(e) => void submit(e)}>
          <Field label={t.username} name="username" required autoComplete="username" />
          {mode === 'register' && (
            <Field label={t.email} name="email" type="email" required autoComplete="email" />
          )}
          <Field
            label={t.password}
            name="password"
            type="password"
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {error && <Notice>{error}</Notice>}
          {info && <Notice kind="success">{info}</Notice>}
          <button className="button primary full" disabled={busy}>
            {busy ? t.loading : mode === 'login' ? t.login : t.register}
            <span>→</span>
          </button>
        </form>
        <div className="form-foot">
          <Link to="/activate">{t.activateAccount} →</Link>
          <span> · </span>
          <Link to="/explore">{t.explore} →</Link>
        </div>
      </section>
    </div>
  );
}

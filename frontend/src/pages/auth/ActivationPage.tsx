import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage, rememberSession, setAccessToken } from '../../api/client';
import { activate, getMe, login, resendActivation } from '../../api/endpoints';
import { Field, Notice } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';

export function ActivationPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useSession();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, run] = usePending();
  const initialUser = new URLSearchParams(location.search).get('username') || '';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get('username'));
    const password = String(data.get('password'));
    const code = String(data.get('code'));
    void run('submit', async () => {
      setError('');
      try {
        await activate({ username, code });
        const pair = await login({ username, password });
        setAccessToken(pair.access_token);
        rememberSession();
        const user = await getMe();
        setSession({ user, accessToken: pair.access_token });
        navigate('/');
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  const resend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const username = String(data.get('username'));
    const password = String(data.get('password'));
    void run('resend', async () => {
      setError('');
      try {
        await resendActivation({ username, password });
        setNotice(t.resendSuccess);
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  return (
    <div className="narrow-page">
      <Link className="back-link" to="/auth">
        ← {t.login}
      </Link>
      <section className="form-card">
        <p className="eyebrow">{t.activateAccount}</p>
        <h1>{t.activateAccount}</h1>
        <p className="muted">{t.activationHint}</p>
        <form className="form-stack" onSubmit={(e) => void submit(e)}>
          <Field label={t.username} name="username" defaultValue={initialUser} required />
          <Field label={t.password} name="password" type="password" required />
          <Field
            label={t.activationCode}
            name="code"
            required
            inputMode="numeric"
            pattern="\d{8}"
            maxLength={8}
          />
          {error && <Notice>{error}</Notice>}
          <button className="button primary full" disabled={pending !== null}>
            {pending === 'submit' ? t.loading : t.activate}
          </button>
        </form>
        <hr />
        <p className="eyebrow">{t.forgotActivation}</p>
        <form className="form-stack" onSubmit={(e) => void resend(e)}>
          <Field label={t.username} name="username" defaultValue={initialUser} required />
          <Field label={t.password} name="password" type="password" required />
          {notice && <Notice kind="success">{notice}</Notice>}
          <button className="button secondary full" disabled={pending !== null}>
            {pending === 'resend' ? t.loading : t.resend}
          </button>
        </form>
      </section>
    </div>
  );
}

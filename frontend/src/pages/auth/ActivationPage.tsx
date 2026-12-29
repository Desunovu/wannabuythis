import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { activate, resendActivation } from '../../api/endpoints';
import { Field, Notice } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { startSession } from '../../app/startSession';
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
  const params = new URLSearchParams(location.search);
  const username = params.get('username') || '';
  const token = params.get('token') || '';
  const canActivate = Boolean(username && token);

  const activateAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run('activate', async () => {
      setError('');
      setNotice('');
      try {
        const pair = await activate({ username, token });
        setSession(await startSession(pair.access_token));
        navigate('/', { replace: true });
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  const resendFor = (resendUsername: string) => {
    void run('resend', async () => {
      setError('');
      setNotice('');
      try {
        await resendActivation({ username: resendUsername });
        setNotice(t.resendSuccess);
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  const resend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    resendFor(username || String(data.get('username') || ''));
  };

  return (
    <div className="narrow-page">
      <Link className="back-link" to="/auth">
        ← {t.login}
      </Link>
      <section className="form-card">
        <p className="eyebrow">{t.activateAccount}</p>
        <h1>{t.activateAccount}</h1>
        <p className="muted">{canActivate ? t.activationHint : t.activationSent}</p>
        {canActivate && (
          <form className="form-stack" onSubmit={activateAccount}>
            <button className="button primary full" disabled={pending !== null}>
              {pending === 'activate' ? t.loading : t.activate}
            </button>
          </form>
        )}
        {error && <Notice>{error}</Notice>}
        {notice && <Notice kind="success">{notice}</Notice>}
        <div className="form-foot">
          {username ? (
            <button
              type="button"
              className="link-button"
              disabled={pending !== null}
              onClick={() => resendFor(username)}
            >
              {pending === 'resend' ? t.loading : t.resend}
            </button>
          ) : (
            <form className="resend-form" onSubmit={resend}>
              <Field label={t.username} name="username" required autoComplete="username" />
              <button className="link-button" disabled={pending !== null}>
                {pending === 'resend' ? t.loading : t.resend}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { changePassword, confirmEmailChange, requestEmailChange } from '../../api/endpoints';
import { Field, Notice, PageTitle } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';

export function ProfilePage() {
  const { session, refreshUser } = useSession();
  const { t } = usePreferences();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [pending, run] = usePending();

  const submit = (
    event: FormEvent<HTMLFormElement>,
    key: string,
    action: (data: FormData) => Promise<void>,
    success: string,
  ) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    void run(key, async () => {
      setError('');
      setNotice('');
      try {
        await action(data);
        setNotice(success);
        if (key === 'email') setConfirming(true);
        else await refreshUser();
        formElement.reset();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  return (
    <div className="narrow-page">
      <Link className="back-link" to="/">
        ← {t.back}
      </Link>
      <PageTitle eyebrow={t.profileName} title={session?.user.username || t.profile} />
      <div className="profile-summary">
        <span className="profile-avatar">{session?.user.username.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{session?.user.email}</strong>
          <small>{session?.user.is_active ? t.accountActive : t.accountInactive}</small>
        </div>
      </div>
      {error && <Notice>{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <section className="form-card profile-form">
        <h2>{t.changeEmail}</h2>
        {!confirming && <p className="muted">{t.changeEmailHint}</p>}
        <form
          className="form-stack"
          onSubmit={(e) =>
            void submit(
              e,
              'email',
              (data) => requestEmailChange({ new_email: String(data.get('new_email')) }),
              t.changeEmailRequestSent,
            )
          }
        >
          <Field label={t.newEmail} name="new_email" type="email" required />
          <button className="button secondary" disabled={pending !== null}>
            {pending === 'email' ? t.loading : t.changeEmail}
          </button>
        </form>
        {confirming && (
          <form
            className="form-stack confirm-email"
            onSubmit={(e) =>
              void submit(
                e,
                'confirm-email',
                (data) => confirmEmailChange({ code: String(data.get('code')) }),
                t.success,
              )
            }
          >
            <p className="muted">{t.emailConfirm}</p>
            <Field
              label={t.verificationCode}
              name="code"
              required
              inputMode="numeric"
              pattern="\d{8}"
              maxLength={8}
            />
            <button className="button primary" disabled={pending !== null}>
              {pending === 'confirm-email' ? t.loading : t.verifyEmail}
            </button>
          </form>
        )}
      </section>
      <section className="form-card profile-form">
        <h2>{t.changePassword}</h2>
        <form
          className="form-stack"
          onSubmit={(e) =>
            void submit(
              e,
              'password',
              (data) =>
                changePassword({
                  old_password: String(data.get('old_password')),
                  new_password: String(data.get('new_password')),
                }),
              t.success,
            )
          }
        >
          <Field label={t.oldPassword} name="old_password" type="password" required />
          <Field label={t.newPassword} name="new_password" type="password" required />
          <button className="button secondary" disabled={pending !== null}>
            {pending === 'password' ? t.loading : t.changePassword}
          </button>
        </form>
      </section>
    </div>
  );
}

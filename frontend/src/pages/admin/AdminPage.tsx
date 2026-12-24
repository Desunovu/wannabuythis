import { useEffect, useState } from 'react';
import { errorMessage } from '../../api/client';
import {
  activateUser,
  changeUserEmail,
  changeUserPassword,
  deactivateUser,
  listUsers,
  type AdminUser,
} from '../../api/endpoints';
import { EmptyState, ErrorState, Field, Loading, Notice, PageTitle } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { usePreferences } from '../../usePreferences';

const USERS_PAGE_SIZE = 20;

export function AdminPage() {
  const { t, number } = usePreferences();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [pending, run] = usePending();
  const [editing, setEditing] = useState<{ username: string; field: 'email' | 'password' } | null>(null);

  useEffect(() => {
    let active = true;
    listUsers({ offset })
      .then((data) => {
        if (active) {
          setUsers(data);
          setLoadError('');
        }
      })
      .catch((e) => {
        if (active) setLoadError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [offset, revision]);

  const retry = () => {
    setLoading(true);
    setLoadError('');
    setError('');
    setRevision((value) => value + 1);
  };

  const page = (nextOffset: number) => {
    setLoading(true);
    setLoadError('');
    setError('');
    setOffset(nextOffset);
  };

  const act = (key: string, operation: () => Promise<void>) =>
    run(key, async () => {
      setError('');
      setNotice('');
      try {
        await operation();
        setEditing(null);
        setNotice(t.success);
        try {
          setUsers(await listUsers({ offset }));
        } catch (e) {
          setLoadError(errorMessage(e));
        }
      } catch (e) {
        setError(errorMessage(e));
      }
    });

  return (
    <section className="admin-page">
      <PageTitle eyebrow={t.admin} title={t.users} />
      {error && <Notice>{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      {loading ? (
        <Loading />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={retry} />
      ) : users.length ? (
        <div className="users-table">
          <div className="table-head">
            <span>{t.username}</span>
            <span>{t.status}</span>
            <span>{t.adminActions}</span>
          </div>
          {users.map(({ username, is_active, is_superuser }) => (
            <div className="user-row" key={username}>
              <strong>{username}</strong>
              <span className={is_active ? 'status-on' : 'status-off'}>
                {is_active ? t.accountActive : t.accountInactive}
              </span>
              <div className="user-actions">
                {is_active ? (
                  !is_superuser && (
                    <button
                      className="small-button"
                      disabled={pending !== null}
                      onClick={() => {
                        if (window.confirm(t.deactivateConfirm))
                          void act(`deactivate:${username}`, () => deactivateUser(username));
                      }}
                    >
                      {pending === `deactivate:${username}` ? t.loading : t.deactivateUser}
                    </button>
                  )
                ) : (
                  <button
                    className="small-button"
                    disabled={pending !== null}
                    onClick={() => void act(`activate:${username}`, () => activateUser(username))}
                  >
                    {pending === `activate:${username}` ? t.loading : t.activateUser}
                  </button>
                )}
                <button
                  className="small-button"
                  disabled={pending !== null}
                  onClick={() => setEditing({ username, field: 'email' })}
                >
                  {t.changeEmail}
                </button>
                <button
                  className="small-button"
                  disabled={pending !== null}
                  onClick={() => setEditing({ username, field: 'password' })}
                >
                  {t.adminPassword}
                </button>
              </div>
              {editing?.username === username && (
                <form
                  className="admin-edit-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    const value = String(data.get('value') ?? '');
                    if (editing.field === 'email') {
                      void act(`save:${username}`, () => changeUserEmail(username, { new_email: value }));
                    } else {
                      void act(`save:${username}`, () => changeUserPassword(username, { new_password: value }));
                    }
                  }}
                >
                  <Field
                    label={editing.field === 'email' ? t.newEmail : t.newPassword}
                    name="value"
                    type={editing.field === 'email' ? 'email' : 'password'}
                    required
                    autoComplete="off"
                  />
                  <button className="button primary" disabled={pending !== null}>
                    {pending === `save:${username}` ? t.loading : t.save}
                  </button>
                  <button
                    className="button secondary"
                    type="button"
                    disabled={pending !== null}
                    onClick={() => setEditing(null)}
                  >
                    {t.cancel}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t.noUsers} />
      )}
      {!loading && (offset > 0 || (!loadError && users.length === USERS_PAGE_SIZE)) && (
        <nav className="pagination" aria-label={t.pagination}>
          <button
            className="button secondary"
            disabled={offset === 0 || pending !== null}
            onClick={() => page(Math.max(0, offset - USERS_PAGE_SIZE))}
          >
            {t.previous}
          </button>
          <span>
            {t.page} {number(offset / USERS_PAGE_SIZE + 1)}
          </span>
          <button
            className="button secondary"
            disabled={!!loadError || pending !== null || users.length < USERS_PAGE_SIZE}
            onClick={() => page(offset + USERS_PAGE_SIZE)}
          >
            {t.next}
          </button>
        </nav>
      )}
    </section>
  );
}

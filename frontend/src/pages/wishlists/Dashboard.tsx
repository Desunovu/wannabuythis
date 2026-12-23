import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage, json, request, type Wishlist } from '../../api/client';
import { EmptyState, Field, Loading, Notice, PageTitle } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';
import { WishlistCard } from './WishlistCard';

export function Dashboard() {
  const { session } = useSession();
  const { t, number } = usePreferences();
  const [lists, setLists] = useState<Wishlist[]>([]);
  const [archived, setArchived] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [pending, run] = usePending();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLists(await request<Wishlist[]>(`/wishlists/${archived ? 'archived' : ''}?limit=20&offset=${offset}`));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [archived, offset]);

  useEffect(() => {
    let active = true;
    request<Wishlist[]>(`/wishlists/${archived ? 'archived' : ''}?limit=20&offset=${offset}`)
      .then((data) => {
        if (active) setLists(data);
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [archived, offset]);

  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const wishlistName = String(data.get('name'));
    const isPublic = data.get('public') === 'on';
    void run('create', async () => {
      setError('');
      try {
        await request('/wishlists/create', {
          method: 'POST',
          body: json({ wishlist_name: wishlistName, is_public: isPublic }),
        });
        setShowCreate(false);
        await load();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  return (
    <section className="dashboard">
      <PageTitle
        eyebrow={`${t.user} · ${session?.user.username}`}
        title={archived ? t.archived : t.wishlists}
        action={
          <button className="button primary" onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? (
              t.cancel
            ) : (
              <>
                <span>＋</span>
                {t.createWishlist}
              </>
            )}
          </button>
        }
      />
      <div className="page-toolbar">
        <div className="segmented">
          <button
            className={!archived ? 'active' : ''}
            aria-pressed={!archived}
            onClick={() => {
              setLoading(true);
              setError('');
              setOffset(0);
              setArchived(false);
            }}
          >
            {t.wishlists}
          </button>
          <button
            className={archived ? 'active' : ''}
            aria-pressed={archived}
            onClick={() => {
              setLoading(true);
              setError('');
              setOffset(0);
              setArchived(true);
            }}
          >
            {t.archived}
          </button>
        </div>
        <Link className="subtle-link" to="/explore">
          {t.explore} →
        </Link>
      </div>
      {showCreate && (
        <form className="inline-form create-form" onSubmit={(e) => void create(e)}>
          <Field label={t.wishlistName} name="name" required maxLength={255} />
          <label className="check-field">
            <input name="public" type="checkbox" />
            {t.public}
          </label>
          <button className="button primary" disabled={pending !== null}>
            {pending === 'create' ? t.loading : t.create}
          </button>
        </form>
      )}
      {error && <Notice>{error}</Notice>}
      {loading ? (
        <Loading />
      ) : lists.length ? (
        <div className="wishlist-grid">
          {lists.map((list, index) => (
            <WishlistCard key={list.uuid} list={list} index={index} onChange={load} />
          ))}
        </div>
      ) : (
        <EmptyState title={t.empty} onCreate={() => setShowCreate(true)} />
      )}
      {!loading && (offset > 0 || lists.length === 20) && (
        <nav className="pagination" aria-label={t.pagination}>
          <button
            className="button secondary"
            disabled={offset === 0}
            onClick={() => {
              setLoading(true);
              setOffset((value) => Math.max(0, value - 20));
            }}
          >
            {t.previous}
          </button>
          <span>
            {t.page} {number(offset / 20 + 1)}
          </span>
          <button
            className="button secondary"
            disabled={lists.length < 20}
            onClick={() => {
              setLoading(true);
              setOffset((value) => value + 20);
            }}
          >
            {t.next}
          </button>
        </nav>
      )}
      <div className="welcome-strip">
        <div className="welcome-icon">✧</div>
        <div>
          <strong>{t.tagline}</strong>
          <p>
            {t.pageCount} {number(lists.length)}
          </p>
        </div>
      </div>
    </section>
  );
}

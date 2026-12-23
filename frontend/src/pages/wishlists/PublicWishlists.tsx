import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, request, type Wishlist } from '../../api/client';
import { EmptyState, Loading, Notice, PageTitle } from '../../components/ui';
import { usePreferences } from '../../usePreferences';
import { WishlistCard } from './WishlistCard';

const toPath = (username: string, offset = 0) =>
  `/wishlists/user/${encodeURIComponent(username)}?limit=20&offset=${offset}`;

export function PublicWishlists() {
  const { username = '' } = useParams();
  return <PublicWishlistsForUser key={username} username={username} />;
}

function PublicWishlistsForUser({ username }: { username: string }) {
  const { t, number } = usePreferences();
  const [lists, setLists] = useState<Wishlist[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void request<Wishlist[]>(toPath(username, offset), { signal: controller.signal })
      .then((data) => {
        setLists(data);
        setError('');
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(errorMessage(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [username, offset, revision]);

  return (
    <section className="dashboard">
      <Link className="back-link" to="/explore">
        ← {t.explore}
      </Link>
      <PageTitle eyebrow={t.shared} title={username} />
      {error && <Notice>{error}</Notice>}
      {loading ? (
        <Loading />
      ) : lists.filter((list) => list.is_public && !list.is_archived).length ? (
        <div className="wishlist-grid">
          {lists
            .filter((list) => list.is_public && !list.is_archived)
            .map((list, index) => (
              <WishlistCard key={list.uuid} list={list} index={index} onChange={() => setRevision((value) => value + 1)} />
            ))}
        </div>
      ) : (
        <EmptyState title={t.empty} />
      )}
      {!loading && (offset > 0 || lists.length === 20) && (
        <nav className="pagination" aria-label={t.pagination}>
          <button
            className="button secondary"
            disabled={offset === 0}
            onClick={() => {
              setLoading(true);
              setError('');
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
              setError('');
              setOffset((value) => value + 20);
            }}
          >
            {t.next}
          </button>
        </nav>
      )}
    </section>
  );
}

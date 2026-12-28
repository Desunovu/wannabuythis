import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { getUserWishlists, type Wishlist } from '../../api/endpoints';
import { EmptyState, ErrorState, Loading, PageTitle } from '../../components/ui';
import { usePreferences } from '../../usePreferences';
import { WishlistCard } from './WishlistCard';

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
  const visibleLists = lists.filter((list) => list.is_public && !list.is_archived);

  const retry = () => {
    setLoading(true);
    setError('');
    setRevision((value) => value + 1);
  };

  const page = (nextOffset: number) => {
    setLoading(true);
    setError('');
    setOffset(nextOffset);
  };

  useEffect(() => {
    const controller = new AbortController();
    void getUserWishlists(username, { offset }, { signal: controller.signal })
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
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : visibleLists.length ? (
        <div className="wishlist-grid">
          {visibleLists.map((list, index) => (
            <WishlistCard key={list.uuid} list={list} index={index} onChange={() => setRevision((value) => value + 1)} />
          ))}
        </div>
      ) : (
        <EmptyState title={t.emptyPublic} />
      )}
      {!loading && (offset > 0 || (!error && lists.length === 20)) && (
        <nav className="pagination" aria-label={t.pagination}>
          <button
            className="button secondary"
            disabled={offset === 0}
            onClick={() => page(Math.max(0, offset - 20))}
          >
            {t.previous}
          </button>
          <span>
            {t.page} {number(offset / 20 + 1)}
          </span>
          <button
            className="button secondary"
            disabled={!!error || lists.length < 20}
            onClick={() => page(offset + 20)}
          >
            {t.next}
          </button>
        </nav>
      )}
    </section>
  );
}

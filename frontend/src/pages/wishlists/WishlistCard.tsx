import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import { archiveWishlist, setWishlistVisibility, unarchiveWishlist, type Wishlist } from '../../api/endpoints';
import { usePending } from '../../hooks/usePending';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';

export function WishlistCard({ list, index, onChange }: { list: Wishlist; index: number; onChange: () => void }) {
  const { t, date, number, itemCount } = usePreferences();
  const { session } = useSession();
  const [pending, run] = usePending();
  const [err, setErr] = useState('');
  const owner = session?.user.username === list.owner_username;
  const action = (key: string, operation: () => Promise<void>) =>
    run(key, async () => {
      setErr('');
      try {
        await operation();
        onChange();
      } catch (e) {
        setErr(errorMessage(e));
      }
    });

  return (
    <article className={`wishlist-card color-${index % 4}`}>
      <div className="card-top">
        <span className="card-icon">{['✿', '✦', '♡', '✳'][index % 4]}</span>
        <div className="card-menu">
          {list.is_public && <span className="tag">{t.public}</span>}
          {owner && (
            <button
              className="icon-button"
              disabled={pending !== null}
              title={list.is_archived ? t.unarchive : t.archive}
              onClick={() =>
                void action('archive', () =>
                  list.is_archived ? unarchiveWishlist(list.uuid) : archiveWishlist(list.uuid),
                )
              }
            >
              {list.is_archived ? '↶' : '⌑'}
            </button>
          )}
        </div>
      </div>
      <Link to={`/wishlists/${list.uuid}`} state={{ wishlist: list }} className="card-title">
        {list.name}
        <span>↗</span>
      </Link>
      <p className="card-subtitle">
        {number(list.items.length)} {itemCount(list.items.length)} · {date(list.created_at)}
      </p>
      <div className="card-bottom">
        <span className="tiny-avatars">{list.owner_username.slice(0, 1).toUpperCase()}</span>
        <span>{list.owner_username}</span>
        {owner && (
          <button
            className="privacy-button"
            disabled={pending !== null}
            onClick={() =>
              void action('visibility', () => setWishlistVisibility(list.uuid, { is_public: !list.is_public }))
            }
          >
            {pending === 'visibility' ? t.loading : list.is_public ? t.makePrivate : t.makePublic}
          </button>
        )}
      </div>
      {err && <small className="inline-error">{err}</small>}
    </article>
  );
}

import { Link } from 'react-router-dom';
import type { Wishlist } from '../../api/endpoints';
import { usePreferences } from '../../usePreferences';

export function WishlistCard({ list, index }: { list: Wishlist; index: number }) {
  const { t, date, number, itemCount } = usePreferences();

  return (
    <article className={`wishlist-card color-${index % 4}`}>
      <div className="card-top">
        <span className="card-icon">{['✿', '✦', '♡', '✳'][index % 4]}</span>
        <div className="card-menu">
          <span className={`tag ${list.is_public ? 'public' : 'private'}`}>
            {list.is_public ? t.public : t.private}
          </span>
          {list.is_archived && <span className="tag archived">{t.archived}</span>}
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
      </div>
    </article>
  );
}

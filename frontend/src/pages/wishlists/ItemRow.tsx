import type { WishlistItem } from '../../api/endpoints';
import { usePreferences } from '../../usePreferences';

export function ItemRow({
  item,
  owner,
  busy,
  onPurchased,
  onRemove,
}: {
  item: WishlistItem;
  owner: boolean;
  busy: boolean;
  onPurchased: () => void;
  onRemove: () => void;
}) {
  const { t, date, number } = usePreferences();
  return (
    <article className={`item-row ${item.is_purchased ? 'is-purchased' : ''}`}>
      <button
        className="purchase-check"
        onClick={owner ? onPurchased : undefined}
        disabled={!owner || busy}
        aria-label={item.is_purchased ? t.undoPurchased : t.markPurchased}
        aria-pressed={item.is_purchased}
      >
        {item.is_purchased ? '✓' : ''}
      </button>
      <div className="item-main">
        <strong>{item.name}</strong>
        <small>{date(item.created_at)}</small>
      </div>
      <span className="item-quantity">
        {number(item.quantity)}{' '}
        {item.measurement_unit === 'piece' ? t.piece : item.measurement_unit === 'meter' ? t.meter : t.kg}
      </span>
      <span className={`priority priority-${item.priority}`}>{t.priorityNames[item.priority - 1]}</span>
      <span className="item-state">{item.is_purchased ? t.purchased : ''}</span>
      {owner && (
        <button
          className="icon-button danger-icon"
          onClick={onRemove}
          disabled={busy}
          title={t.remove}
          aria-label={t.remove}
        >
          ×
        </button>
      )}
    </article>
  );
}

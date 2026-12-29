import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, errorMessage } from '../../api/client';
import {
  addWishlistItem,
  archiveWishlist,
  changeWishlistName,
  getWishlist,
  markWishlistItemAsNotPurchased,
  markWishlistItemAsPurchased,
  removeWishlistItem,
  setWishlistVisibility,
  unarchiveWishlist,
  type Priority,
  type Unit,
  type Wishlist,
  type WishlistItem,
} from '../../api/endpoints';
import { EmptyState, ErrorState, Field, Loading, Notice, PageTitle } from '../../components/ui';
import { usePending } from '../../hooks/usePending';
import { useSession } from '../../app/useSession';
import { usePreferences } from '../../usePreferences';
import { ItemRow } from './ItemRow';

type ItemFilter = 'all' | 'unpurchased' | 'purchased';
type ItemSort = 'priority' | 'date';

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand('copy')) throw new Error('Copy failed');
  } finally {
    textarea.remove();
  }
}

export function WishlistPage() {
  const { uuid = '' } = useParams();
  const { t, date, number, itemCount } = usePreferences();
  const { session, loading } = useSession();
  const location = useLocation();
  const routeWishlist = (location.state as { wishlist?: Wishlist } | null)?.wishlist;
  const sharedWishlist = !session && routeWishlist?.uuid === uuid && routeWishlist.is_public && !routeWishlist.is_archived ? routeWishlist : null;
  const [loadedList, setLoadedList] = useState<Wishlist | null>(null);
  const [loadedUuid, setLoadedUuid] = useState('');
  const [loadError, setLoadError] = useState<{ message: string; retryable: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [copiedUuid, setCopiedUuid] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [filterState, setFilterState] = useState<{ uuid: string; value: ItemFilter }>({ uuid, value: 'all' });
  const [sortState, setSortState] = useState<{ uuid: string; value: ItemSort }>({ uuid, value: 'priority' });
  if (filterState.uuid !== uuid) setFilterState({ uuid, value: 'all' });
  if (sortState.uuid !== uuid) setSortState({ uuid, value: 'priority' });
  const filter = filterState.uuid === uuid ? filterState.value : 'all';
  const setFilter = (value: ItemFilter) => setFilterState({ uuid, value });
  const sort = sortState.uuid === uuid ? sortState.value : 'priority';
  const setSort = (value: ItemSort) => setSortState({ uuid, value });
  const list = sharedWishlist ?? (loadedList?.uuid === uuid && (session || (loadedList.is_public && !loadedList.is_archived)) ? loadedList : null);
  const isLoading = loading || (!sharedWishlist && loadedUuid !== uuid);

  const load = useCallback(async () => {
    try {
      setLoadedList(await getWishlist(uuid));
      setLoadError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [uuid]);

  useEffect(() => {
    if (loading || sharedWishlist) return;
    let active = true;
    getWishlist(uuid)
      .then((data) => {
        if (active) {
          setLoadedList(data);
          setLoadError(null);
          setError('');
        }
      })
      .catch((e) => {
        if (active) {
          setLoadError({
            message: errorMessage(e),
            retryable: !(e instanceof ApiError && e.status === 404),
          });
        }
      })
      .finally(() => {
        if (active) setLoadedUuid(uuid);
      });
    return () => {
      active = false;
    };
  }, [uuid, sharedWishlist, loading, session?.user.username, revision]);

  const retryLoad = () => {
    setError('');
    setLoadError(null);
    setLoadedUuid('');
    setRevision((value) => value + 1);
  };

  const [pending, run] = usePending();
  const action = (key: string, operation: () => Promise<void>) =>
    run(key, async () => {
      setError('');
      setCopiedUuid(null);
      try {
        await operation();
        await load();
      } catch (e) {
        setError(errorMessage(e));
      }
    });

  const copyLink = () => {
    void run('copy', async () => {
      setError('');
      setCopiedUuid(null);
      try {
        await copyText(`${window.location.origin}/wishlists/${uuid}`);
        setCopiedUuid(uuid);
      } catch {
        setError(t.copyFailed);
      }
    });
  };

  const addItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name'));
    const quantity = Number(data.get('quantity'));
    const measurementUnit = String(data.get('unit')) as Unit;
    const priority = Number(data.get('priority')) as Priority;
    void run('add', async () => {
      setError('');
      setCopiedUuid(null);
      try {
        await addWishlistItem(uuid, { name, quantity, measurement_unit: measurementUnit, priority });
        setAddOpen(false);
        setFilterState((state) =>
          state.uuid === uuid && state.value === 'purchased' ? { uuid, value: 'all' } : state,
        );
        await load();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  const renameList = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const newName = String(data.get('name'));
    void run('rename', async () => {
      setError('');
      setCopiedUuid(null);
      try {
        await changeWishlistName(uuid, { new_name: newName });
        setRenameOpen(false);
        await load();
      } catch (e) {
        setError(errorMessage(e));
      }
    });
  };

  const removeItem = (item: WishlistItem) => {
    if (!window.confirm(t.removeConfirm)) return;
    void action(`remove:${item.uuid}`, () => removeWishlistItem(uuid, { item_uuid: item.uuid }));
  };

  if (isLoading) return <Loading />;
  if (!list) {
    return (
      <div className="narrow-page">
        {loadError?.retryable ? (
          <ErrorState message={loadError.message} onRetry={retryLoad} />
        ) : (
          <Notice>{loadError?.message || error || t.notFound}</Notice>
        )}
        <Link className="button secondary" to="/">
          {t.back}
        </Link>
      </div>
    );
  }
  const isOwner = session?.user.username === list.owner_username;
  const notice = error || loadError?.message;
  const visibleItems = [...(filter === 'all' ? list.items : list.items.filter((item) => (filter === 'purchased') === item.is_purchased))].sort((a, b) => {
    if (sort === 'priority' && a.priority !== b.priority) return b.priority - a.priority;
    const byDate = Date.parse(a.created_at) - Date.parse(b.created_at);
    return Number.isFinite(byDate) && byDate !== 0 ? byDate : a.uuid.localeCompare(b.uuid);
  });

  return (
    <section className="detail-page">
      <Link className="back-link" to="/">
        ← {t.back}
      </Link>
      <PageTitle
        eyebrow={`${list.owner_username} · ${date(list.created_at)}`}
        title={list.name}
        action={
          isOwner ? (
            <div className="detail-actions">
              <button className="button secondary" onClick={() => setRenameOpen((v) => !v)}>
                {t.rename}
              </button>
              <button
                className="button secondary"
                disabled={pending !== null}
                onClick={() =>
                  void action('visibility', () =>
                    setWishlistVisibility(uuid, { is_public: !list.is_public }),
                  )
                }
              >
                {pending === 'visibility' ? t.loading : list.is_public ? t.makePrivate : t.makePublic}
              </button>
              {list.is_public && (
                <button className="button secondary" disabled={pending !== null} onClick={copyLink}>
                  {pending === 'copy' ? t.loading : t.copyLink}
                </button>
              )}
              <button
                className="button secondary"
                disabled={pending !== null}
                onClick={() =>
                  void action('archive', () =>
                    list.is_archived ? unarchiveWishlist(uuid) : archiveWishlist(uuid),
                  )
                }
              >
                {pending === 'archive' ? t.loading : list.is_archived ? t.unarchive : t.archive}
              </button>
              <button className="button primary" onClick={() => setAddOpen((v) => !v)}>
                {addOpen ? t.cancel : `＋ ${t.addItem}`}
              </button>
            </div>
          ) : (
            <span className="tag large">{t.shared}</span>
          )
        }
      />
      <div className="detail-badges">
        <span className={`tag large ${list.is_public ? 'public' : 'private'}`}>
          {list.is_public ? t.public : t.private}
        </span>
        {list.is_archived && <span className="tag large archived">{t.archived}</span>}
      </div>
      {notice && <Notice>{notice}</Notice>}
      {copiedUuid === uuid && <Notice kind="success">{t.linkCopied}</Notice>}
      {renameOpen && (
        <form className="inline-form" onSubmit={(e) => void renameList(e)}>
          <Field label={t.wishlistName} name="name" defaultValue={list.name} required maxLength={255} />
          <button className="button primary" disabled={pending !== null}>
            {pending === 'rename' ? t.loading : t.save}
          </button>
        </form>
      )}
      {addOpen && (
        <form className="inline-form add-form" onSubmit={(e) => void addItem(e)}>
          <Field label={t.itemName} name="name" required maxLength={255} />
          <Field label={t.quantity} name="quantity" type="number" min="1" max="1000" defaultValue="1" required />
          <label className="field">
            <span>{t.unit}</span>
            <select name="unit">
              <option value="piece">{t.piece}</option>
              <option value="meter">{t.meter}</option>
              <option value="kg.">{t.kg}</option>
            </select>
          </label>
          <label className="field">
            <span>{t.priority}</span>
            <select name="priority" defaultValue="2">
              <option value="1">{t.priorityNames[0]}</option>
              <option value="2">{t.priorityNames[1]}</option>
              <option value="3">{t.priorityNames[2]}</option>
            </select>
          </label>
          <button className="button primary" disabled={pending !== null}>
            {pending === 'add' ? t.loading : t.addItem}
          </button>
        </form>
      )}
      {list.items.length > 0 && (
        <div className="page-toolbar">
          <div className="segmented" role="group" aria-label={t.purchaseFilter}>
            <button
              className={filter === 'all' ? 'active' : ''}
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              {t.filterAll}
            </button>
            <button
              className={filter === 'unpurchased' ? 'active' : ''}
              aria-pressed={filter === 'unpurchased'}
              onClick={() => setFilter('unpurchased')}
            >
              {t.filterUnpurchased}
            </button>
            <button
              className={filter === 'purchased' ? 'active' : ''}
              aria-pressed={filter === 'purchased'}
              onClick={() => setFilter('purchased')}
            >
              {t.filterPurchased}
            </button>
          </div>
          <div className="segmented" role="group" aria-label={t.sortItems}>
            <button
              className={sort === 'priority' ? 'active' : ''}
              aria-pressed={sort === 'priority'}
              onClick={() => setSort('priority')}
            >
              {t.sortByPriority}
            </button>
            <button
              className={sort === 'date' ? 'active' : ''}
              aria-pressed={sort === 'date'}
              onClick={() => setSort('date')}
            >
              {t.sortByDate}
            </button>
          </div>
        </div>
      )}
      <div className="items-panel">
        {list.items.length ? (
          visibleItems.length ? (
            visibleItems.map((item) => (
              <ItemRow
                key={item.uuid}
                item={item}
                owner={isOwner}
                busy={pending !== null}
                onPurchased={() =>
                  void action(`purchase:${item.uuid}`, () =>
                    item.is_purchased
                      ? markWishlistItemAsNotPurchased(uuid, { item_uuid: item.uuid })
                      : markWishlistItemAsPurchased(uuid, { item_uuid: item.uuid }),
                  )
                }
                onRemove={() => removeItem(item)}
              />
            ))
          ) : (
            <EmptyState title={t.emptyFiltered} />
          )
        ) : (
          <EmptyState
            title={isOwner ? t.emptyItems : t.emptyPublic}
            actionLabel={t.addItem}
            onCreate={isOwner ? () => setAddOpen(true) : undefined}
          />
        )}
      </div>
      <div className="detail-meta">
        <span>
          {number(list.items.length)} {itemCount(list.items.length)}
        </span>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { errorMessage, form, forgetSession, json, refreshSession, rememberSession, request, setAccessToken, setUnauthorizedHandler, type AccessToken, type AdminUser, type User, type Wishlist, type WishlistItem } from './api/client';
import { usePreferences } from './usePreferences';

type Session = { user: User; accessToken: string };
type SessionContextValue = { session: Session | null; loading: boolean; setSession: (value: Session | null) => void; refreshUser: () => Promise<void> };
import { createContext, useContext } from 'react';
const SessionContext = createContext<SessionContextValue | null>(null);
function useSession() { const context = useContext(SessionContext); if (!context) throw new Error('SessionProvider missing'); return context; }
const toPath = (username: string, offset = 0) => `/wishlists/user/${encodeURIComponent(username)}?limit=20&offset=${offset}`;
const USERS_PAGE_SIZE = 20;
const usersPath = (offset = 0) => `/admin/users?limit=${USERS_PAGE_SIZE}&offset=${offset}`;

function usePending() {
  const [pending, setPending] = useState<string | null>(null);
  const locked = useRef(false);
  const run = async (key: string, task: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true; setPending(key);
    try { await task(); } finally { locked.current = false; setPending(null); }
  };
  return [pending, run] as const;
}

export function App() {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const setSession = useCallback((next: Session | null) => {
    setSessionState(next); setAccessToken(next?.accessToken ?? null);
    if (!next) forgetSession();
  }, []);
  const refreshUser = useCallback(async () => {
    if (!session) return;
    const user = await request<User>('/users/me');
    setSessionState((current) => current ? { ...current, user } : current);
  }, [session, setSessionState]);

  useEffect(() => {
    let active = true;
    setUnauthorizedHandler(() => setSession(null));
    const resume = async () => {
      try {
        const outcome = await refreshSession();
        if (!active || outcome.status !== 'refreshed') return;
        const user = await request<User>('/users/me');
        if (active) setSessionState({ user, accessToken: outcome.tokens.access_token });
      } catch { /* keep the session cookie so a transient failure can retry */ }
      finally { if (active) setLoading(false); }
    };
    void resume();
    return () => { active = false; };
  }, [setSession]);

  const value = useMemo(() => ({ session, loading, setSession, refreshUser }), [session, loading, setSession, refreshUser]);
  return <SessionContext.Provider value={value}><Shell><Routes>
    <Route path="/" element={loading ? <Loading /> : session ? <Dashboard /> : <Landing />} />
    <Route path="/auth" element={loading ? <Loading /> : session ? <Navigate to="/" replace /> : <AuthPage />} />
    <Route path="/activate" element={<ActivationPage />} />
    <Route path="/explore" element={<ExplorePage />} />
    <Route path="/explore/:username" element={<PublicWishlists />} />
    <Route path="/users/:username" element={<PublicWishlists />} />
    <Route path="/wishlists/:uuid" element={<WishlistPage />} />
    <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
    <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
    <Route path="*" element={<NotFound />} />
  </Routes></Shell></SessionContext.Provider>;
}

function Shell({ children }: { children: ReactNode }) {
  const { session, loading, setSession } = useSession();
  const { lang, theme, t, setLang, setTheme } = usePreferences();
  const navigate = useNavigate();
  const signOut = async () => {
    try { await request('/auth/logout', { method: 'POST' }); } catch { /* local sign-out still completes */ }
    setSession(null); navigate('/');
  };
  return <div className="app-shell">
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>{t.brand}</span></Link>
      <div className="topbar-actions"><div className="settings-pill" aria-label={t.language}>
        <button className={`setting-button ${lang === 'en' ? 'selected' : ''}`} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
        <button className={`setting-button ${lang === 'ru' ? 'selected' : ''}`} onClick={() => setLang('ru')} aria-pressed={lang === 'ru'}>РУ</button>
      </div><button className="theme-toggle" onClick={() => setTheme(theme === 'modern' ? 'retro' : 'modern')} aria-label={`${t.theme}: ${theme === 'modern' ? t.modern : t.retro}`} title={t.theme}>{theme === 'modern' ? '▧' : '✦'}<span>{theme === 'modern' ? t.modern : t.retro}</span></button>
        {loading ? <span className="loading-dot" aria-label={t.loading} /> : session ? <>{session.user.is_superuser && <Link className="text-button admin-shortcut" to="/admin">{t.admin}</Link>}<Link className="avatar-link" to="/profile" title={t.profile}>{session.user.username.slice(0, 1).toUpperCase()}</Link><button className="text-button" onClick={() => void signOut()}>{t.signOut}</button></> : <Link className="text-button" to="/auth">{t.login}</Link>}
      </div>
    </header>
    <main className="main-content">{children}</main>
    <footer className="footer"><span>{t.footer} <span className="heart">♥</span></span><span>© WannaBuyThis</span></footer>
  </div>;
}

function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, loading } = useSession(); const { t } = usePreferences();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/auth" replace />;
  if (admin && !session.user.is_superuser) return <Notice>{t.noAccess}</Notice>;
  return children;
}
function Loading() { const { t } = usePreferences(); return <div className="loading-state" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /><span>{t.loading}</span></div>; }
function Notice({ children, kind = 'error' }: { children: ReactNode; kind?: 'error' | 'success' }) { return <div role={kind === 'error' ? 'alert' : 'status'} aria-live={kind === 'error' ? 'assertive' : 'polite'} className={`notice ${kind}`}>{children}</div>; }
function PageTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) { return <div className="page-title"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1></div>{action}</div>; }

function Landing() {
  const { t } = usePreferences();
  return <section className="hero"><div className="hero-copy"><span className="eyebrow">{t.motto}</span><h1>{t.tagline}</h1><p>{t.bodyCopy}</p><div className="hero-actions"><Link className="button primary" to="/auth?mode=register">{t.register}<span>↗</span></Link><Link className="button secondary" to="/auth">{t.login}</Link></div><Link className="subtle-link" to="/explore">{t.explore} <span>→</span></Link></div>
    <div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-note note-one"><span>✿</span><strong>little things</strong><small>worth dreaming of</small></div><div className="art-note note-two"><span>♡</span><strong>good ideas</strong><small>all in one place</small></div><div className="art-center">✦</div><div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✧</div></div></section>;
}

function AuthPage() {
  const { t } = usePreferences(); const { setSession } = useSession(); const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>(new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [info, setInfo] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setInfo(''); const data = new FormData(event.currentTarget);
    const username = String(data.get('username') || ''); const password = String(data.get('password') || '');
    try {
      if (mode === 'register') {
        await request('/auth/register', { method: 'POST', body: form({ username, email: String(data.get('email') || ''), password }) });
        setInfo(t.activationSent); navigate(`/activate?username=${encodeURIComponent(username)}`);
      } else {
        const pair = await request<AccessToken>('/auth/login', { method: 'POST', body: form({ username, password, grant_type: 'password' }) });
        setAccessToken(pair.access_token); rememberSession();
        const user = await request<User>('/users/me'); setSession({ user, accessToken: pair.access_token }); navigate('/');
      }
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  return <div className="auth-layout"><div className="auth-aside"><span className="eyebrow">{t.brand}</span><div className="auth-aside-art">✿</div><h2>{t.tagline}</h2><p>{t.nextFavorite}</p></div><section className="form-card auth-card"><p className="eyebrow">{mode === 'login' ? t.welcomeBack : t.startList}</p><h1>{mode === 'login' ? t.login : t.register}</h1>
    <div className="tab-switch"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>{t.login}</button><button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>{t.register}</button></div>
    <form className="form-stack" onSubmit={(e) => void submit(e)}><Field label={t.username} name="username" required autoComplete="username" />{mode === 'register' && <Field label={t.email} name="email" type="email" required autoComplete="email" />}<Field label={t.password} name="password" type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />{error && <Notice>{error}</Notice>}{info && <Notice kind="success">{info}</Notice>}<button className="button primary full" disabled={busy}>{busy ? t.loading : mode === 'login' ? t.login : t.register}<span>→</span></button></form>
    <div className="form-foot"><Link to="/activate">{t.activateAccount} →</Link><span> · </span><Link to="/explore">{t.explore} →</Link></div></section></div>;
}

function ActivationPage() {
  const { t } = usePreferences(); const navigate = useNavigate(); const { setSession } = useSession(); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [pending, run] = usePending();
  const initialUser = new URLSearchParams(location.search).get('username') || '';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const username = String(data.get('username')); const password = String(data.get('password')); const code = String(data.get('code'));
    void run('submit', async () => {
      setError('');
      try { await request('/auth/activate', { method: 'POST', body: json({ username, code }) }); const pair = await request<AccessToken>('/auth/login', { method: 'POST', body: form({ username, password, grant_type: 'password' }) }); setAccessToken(pair.access_token); rememberSession(); const user = await request<User>('/users/me'); setSession({ user, accessToken: pair.access_token }); navigate('/'); } catch (e) { setError(errorMessage(e)); }
    });
  };
  const resend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const username = String(data.get('username')); const password = String(data.get('password'));
    void run('resend', async () => {
      setError('');
      try { await request('/auth/resend-activation', { method: 'POST', body: json({ username, password }) }); setNotice(t.resendSuccess); } catch (e) { setError(errorMessage(e)); }
    });
  };
  return <div className="narrow-page"><Link className="back-link" to="/auth">← {t.login}</Link><section className="form-card"><p className="eyebrow">{t.activateAccount}</p><h1>{t.activateAccount}</h1><p className="muted">{t.activationHint}</p><form className="form-stack" onSubmit={(e) => void submit(e)}><Field label={t.username} name="username" defaultValue={initialUser} required /><Field label={t.password} name="password" type="password" required /><Field label={t.activationCode} name="code" required inputMode="numeric" pattern="\d{8}" maxLength={8} />{error && <Notice>{error}</Notice>}<button className="button primary full" disabled={pending !== null}>{pending === 'submit' ? t.loading : t.activate}</button></form><hr /><p className="eyebrow">{t.forgotActivation}</p><form className="form-stack" onSubmit={(e) => void resend(e)}><Field label={t.username} name="username" defaultValue={initialUser} required /><Field label={t.password} name="password" type="password" required />{notice && <Notice kind="success">{notice}</Notice>}<button className="button secondary full" disabled={pending !== null}>{pending === 'resend' ? t.loading : t.resend}</button></form></section></div>;
}

function Dashboard() {
  const { session } = useSession(); const { t, number } = usePreferences();
  const [lists, setLists] = useState<Wishlist[]>([]); const [archived, setArchived] = useState(false); const [offset, setOffset] = useState(0); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [showCreate, setShowCreate] = useState(false); const [pending, run] = usePending();
  const load = useCallback(async () => { setLoading(true); setError(''); try { setLists(await request<Wishlist[]>(`/wishlists/${archived ? 'archived' : ''}?limit=20&offset=${offset}`)); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }, [archived, offset]);
  useEffect(() => { let active = true; request<Wishlist[]>(`/wishlists/${archived ? 'archived' : ''}?limit=20&offset=${offset}`).then((data) => { if (active) setLists(data); }).catch((e) => { if (active) setError(errorMessage(e)); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [archived, offset]);
  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const wishlistName = String(data.get('name')); const isPublic = data.get('public') === 'on';
    void run('create', async () => {
      setError('');
      try { await request('/wishlists/create', { method: 'POST', body: json({ wishlist_name: wishlistName, is_public: isPublic }) }); setShowCreate(false); await load(); } catch (e) { setError(errorMessage(e)); }
    });
  };
  return <section className="dashboard"><PageTitle eyebrow={`${t.user} · ${session?.user.username}`} title={archived ? t.archived : t.wishlists} action={<button className="button primary" onClick={() => setShowCreate((v) => !v)}>{showCreate ? t.cancel : <><span>＋</span>{t.createWishlist}</>}</button>} />
    <div className="page-toolbar"><div className="segmented"><button className={!archived ? 'active' : ''} aria-pressed={!archived} onClick={() => { setLoading(true); setError(''); setOffset(0); setArchived(false); }}>{t.wishlists}</button><button className={archived ? 'active' : ''} aria-pressed={archived} onClick={() => { setLoading(true); setError(''); setOffset(0); setArchived(true); }}>{t.archived}</button></div><Link className="subtle-link" to="/explore">{t.explore} →</Link></div>
    {showCreate && <form className="inline-form create-form" onSubmit={(e) => void create(e)}><Field label={t.wishlistName} name="name" required maxLength={255} /><label className="check-field"><input name="public" type="checkbox" />{t.public}</label><button className="button primary" disabled={pending !== null}>{pending === 'create' ? t.loading : t.create}</button></form>}
    {error && <Notice>{error}</Notice>}{loading ? <Loading /> : lists.length ? <div className="wishlist-grid">{lists.map((list, index) => <WishlistCard key={list.uuid} list={list} index={index} onChange={load} />)}</div> : <EmptyState title={t.empty} onCreate={() => setShowCreate(true)} />}
    {!loading && (offset > 0 || lists.length === 20) && <nav className="pagination" aria-label={t.pagination}><button className="button secondary" disabled={offset === 0} onClick={() => { setLoading(true); setOffset((value) => Math.max(0, value - 20)); }}>{t.previous}</button><span>{t.page} {number(offset / 20 + 1)}</span><button className="button secondary" disabled={lists.length < 20} onClick={() => { setLoading(true); setOffset((value) => value + 20); }}>{t.next}</button></nav>}
    <div className="welcome-strip"><div className="welcome-icon">✧</div><div><strong>{t.tagline}</strong><p>{t.pageCount} {number(lists.length)}</p></div></div>
  </section>;
}

function WishlistCard({ list, index, onChange }: { list: Wishlist; index: number; onChange: () => void }) {
  const { t, date, number } = usePreferences(); const { session } = useSession(); const [pending, run] = usePending(); const [err, setErr] = useState(''); const owner = session?.user.username === list.owner_username;
  const action = (key: string, path: string, method = 'POST', body?: unknown) => run(key, async () => {
    setErr('');
    try { await request(path, { method, ...(body ? { body: json(body) } : {}) }); onChange(); } catch (e) { setErr(errorMessage(e)); }
  });
  return <article className={`wishlist-card color-${index % 4}`}><div className="card-top"><span className="card-icon">{['✿', '✦', '♡', '✳'][index % 4]}</span><div className="card-menu">{list.is_public && <span className="tag">{t.public}</span>}{owner && <button className="icon-button" disabled={pending !== null} title={list.is_archived ? t.unarchive : t.archive} onClick={() => void action('archive', `/wishlists/${list.is_archived ? 'unarchive' : 'archive'}/${list.uuid}`)}>{list.is_archived ? '↶' : '⌑'}</button>}</div></div>
    <Link to={`/wishlists/${list.uuid}`} state={{ wishlist: list }} className="card-title">{list.name}<span>↗</span></Link><p className="card-subtitle">{number(list.items.length)} {t.itemCount} · {date(list.created_at)}</p><div className="card-bottom"><span className="tiny-avatars">{list.owner_username.slice(0, 1).toUpperCase()}</span><span>{list.owner_username}</span>{owner && <button className="privacy-button" disabled={pending !== null} onClick={() => void action('visibility', `/wishlists/set-visibility/${list.uuid}`, 'POST', { is_public: !list.is_public })}>{pending === 'visibility' ? t.loading : list.is_public ? t.makePrivate : t.makePublic}</button>}</div>{err && <small className="inline-error">{err}</small>}</article>;
}

function WishlistPage() {
  const { uuid = '' } = useParams(); const { t, date, number } = usePreferences(); const { session, loading } = useSession(); const location = useLocation(); const routeWishlist = (location.state as { wishlist?: Wishlist } | null)?.wishlist; const sharedWishlist = !session && routeWishlist?.uuid === uuid ? routeWishlist : null; const [loadedList, setLoadedList] = useState<Wishlist | null>(null); const [loadedUuid, setLoadedUuid] = useState(''); const [error, setError] = useState(''); const [addOpen, setAddOpen] = useState(false); const [renameOpen, setRenameOpen] = useState(false); const list = sharedWishlist ?? (loadedList?.uuid === uuid ? loadedList : null); const isLoading = loading || (!sharedWishlist && loadedUuid !== uuid);
  const load = useCallback(async () => { try { setLoadedList(await request<Wishlist>(`/wishlists/${uuid}`)); } catch (e) { setError(errorMessage(e)); } }, [uuid]); useEffect(() => { if (loading || sharedWishlist) return; let active = true; request<Wishlist>(`/wishlists/${uuid}`).then((data) => { if (active) { setLoadedList(data); setError(''); } }).catch((e) => { if (active) setError(errorMessage(e)); }).finally(() => { if (active) setLoadedUuid(uuid); }); return () => { active = false; }; }, [uuid, sharedWishlist, loading, session?.user.username]);
  const [pending, run] = usePending();
  const action = (key: string, path: string, body?: unknown) => run(key, async () => {
    setError('');
    try { await request(path, { method: 'POST', ...(body ? { body: json(body) } : {}) }); await load(); } catch (e) { setError(errorMessage(e)); }
  });
  const addItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const name = String(data.get('name')); const quantity = Number(data.get('quantity')); const measurementUnit = String(data.get('unit')); const priority = Number(data.get('priority'));
    void run('add', async () => {
      setError('');
      try { await request(`/wishlists/add-item/${uuid}`, { method: 'POST', body: json({ name, quantity, measurement_unit: measurementUnit, priority }) }); setAddOpen(false); await load(); } catch (e) { setError(errorMessage(e)); }
    });
  };
  const renameList = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const newName = String(data.get('name'));
    void run('rename', async () => {
      setError('');
      try { await request(`/wishlists/change-name/${uuid}`, { method: 'POST', body: json({ new_name: newName }) }); setRenameOpen(false); await load(); } catch (e) { setError(errorMessage(e)); }
    });
  };
  const removeItem = (item: WishlistItem) => { if (!window.confirm(t.removeConfirm)) return; void action(`remove:${item.uuid}`, `/wishlists/remove-item/${uuid}`, { item_uuid: item.uuid }); };
  if (isLoading) return <Loading />;
  if (!list) return <div className="narrow-page"><Notice>{error || t.notFound}</Notice><Link className="button secondary" to="/">{t.back}</Link></div>;
  const isOwner = session?.user.username === list.owner_username;
  return <section className="detail-page"><Link className="back-link" to="/">← {t.back}</Link><PageTitle eyebrow={`${list.owner_username} · ${date(list.created_at)}`} title={list.name} action={isOwner ? <div className="detail-actions"><button className="button secondary" onClick={() => setRenameOpen((v) => !v)}>{t.rename}</button><button className="button primary" onClick={() => setAddOpen((v) => !v)}>{addOpen ? t.cancel : `＋ ${t.addItem}`}</button></div> : <span className="tag large">{t.shared}</span>} />
    {error && <Notice>{error}</Notice>}{renameOpen && <form className="inline-form" onSubmit={(e) => void renameList(e)}><Field label={t.wishlistName} name="name" defaultValue={list.name} required maxLength={255} /><button className="button primary" disabled={pending !== null}>{pending === 'rename' ? t.loading : t.save}</button></form>}{addOpen && <form className="inline-form add-form" onSubmit={(e) => void addItem(e)}><Field label={t.itemName} name="name" required maxLength={255} /><Field label={t.quantity} name="quantity" type="number" min="1" max="1000" defaultValue="1" required /><label className="field"><span>{t.unit}</span><select name="unit"><option value="piece">{t.piece}</option><option value="meter">{t.meter}</option><option value="kg.">{t.kg}</option></select></label><label className="field"><span>{t.priority}</span><select name="priority" defaultValue="2"><option value="1">{t.priorityNames[0]}</option><option value="2">{t.priorityNames[1]}</option><option value="3">{t.priorityNames[2]}</option></select></label><button className="button primary" disabled={pending !== null}>{pending === 'add' ? t.loading : t.addItem}</button></form>}
    <div className="items-panel">{list.items.length ? list.items.map((item) => <ItemRow key={item.uuid} item={item} owner={isOwner} busy={pending !== null} onPurchased={() => void action(`purchase:${item.uuid}`, `/wishlists/mark-item-as-${item.is_purchased ? 'not-purchased' : 'purchased'}/${uuid}`, { item_uuid: item.uuid })} onRemove={() => removeItem(item)} />) : <EmptyState title={t.empty} onCreate={isOwner ? () => setAddOpen(true) : undefined} />}</div><div className="detail-meta"><span>{number(list.items.length)} {t.itemCount}</span><span>{list.is_public ? t.public : t.private}</span></div>
  </section>;
}
function ItemRow({ item, owner, busy, onPurchased, onRemove }: { item: WishlistItem; owner: boolean; busy: boolean; onPurchased: () => void; onRemove: () => void }) {
  const { t, date, number } = usePreferences();
  return <article className={`item-row ${item.is_purchased ? 'is-purchased' : ''}`}><button className="purchase-check" onClick={owner ? onPurchased : undefined} disabled={!owner || busy} aria-label={item.is_purchased ? t.undoPurchased : t.markPurchased} aria-pressed={item.is_purchased}>{item.is_purchased ? '✓' : ''}</button><div className="item-main"><strong>{item.name}</strong><small>{date(item.created_at)}</small></div><span className="item-quantity">{number(item.quantity)} {item.measurement_unit === 'piece' ? t.piece : item.measurement_unit === 'meter' ? t.meter : t.kg}</span><span className={`priority priority-${item.priority}`}>{t.priorityNames[item.priority - 1]}</span><span className="item-state">{item.is_purchased ? t.purchased : ''}</span>{owner && <button className="icon-button danger-icon" onClick={onRemove} disabled={busy} title={t.remove}>×</button>}</article>;
}

function ProfilePage() {
  const { session, refreshUser } = useSession(); const { t } = usePreferences(); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [confirming, setConfirming] = useState(false); const [pending, run] = usePending();
  const submit = (event: FormEvent<HTMLFormElement>, key: string, path: string, success: string) => {
    event.preventDefault(); const formElement = event.currentTarget; const data = new FormData(formElement);
    const body = Object.fromEntries([...data.entries()].map(([entryKey, value]) => [entryKey, String(value)]));
    void run(key, async () => {
      setError(''); setNotice('');
      try { await request(path, { method: path.endsWith('/confirm') ? 'POST' : 'PATCH', body: json(path.includes('email') && !path.endsWith('/confirm') ? { new_email: body.new_email } : path.includes('password') ? { old_password: body.old_password, new_password: body.new_password } : { code: body.code }) }); setNotice(success); if (path === '/users/me/email') setConfirming(true); else await refreshUser(); formElement.reset(); } catch (e) { setError(errorMessage(e)); }
    });
  };
  return <div className="narrow-page"><Link className="back-link" to="/">← {t.back}</Link><PageTitle eyebrow={t.profileName} title={session?.user.username || t.profile} /><div className="profile-summary"><span className="profile-avatar">{session?.user.username.slice(0, 1).toUpperCase()}</span><div><strong>{session?.user.email}</strong><small>{session?.user.is_active ? t.accountActive : t.accountInactive}</small></div></div>{error && <Notice>{error}</Notice>}{notice && <Notice kind="success">{notice}</Notice>}
    <section className="form-card profile-form"><h2>{t.changeEmail}</h2><p className="muted">{t.changeEmailRequestSent}</p><form className="form-stack" onSubmit={(e) => void submit(e, 'email', '/users/me/email', t.changeEmailRequestSent)}><Field label={t.newEmail} name="new_email" type="email" required /><button className="button secondary" disabled={pending !== null}>{pending === 'email' ? t.loading : t.changeEmail}</button></form>{confirming && <form className="form-stack confirm-email" onSubmit={(e) => void submit(e, 'confirm-email', '/users/me/email/confirm', t.success)}><p className="muted">{t.emailConfirm}</p><Field label={t.activationCode} name="code" required pattern="\d{8}" maxLength={8} /><button className="button primary" disabled={pending !== null}>{pending === 'confirm-email' ? t.loading : t.verifyEmail}</button></form>}</section>
    <section className="form-card profile-form"><h2>{t.changePassword}</h2><form className="form-stack" onSubmit={(e) => void submit(e, 'password', '/users/me/password', t.success)}><Field label={t.oldPassword} name="old_password" type="password" required /><Field label={t.newPassword} name="new_password" type="password" required /><button className="button secondary" disabled={pending !== null}>{pending === 'password' ? t.loading : t.changePassword}</button></form></section>
  </div>;
}

function AdminPage() {
  const { t, number } = usePreferences();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyUser, setBusyUser] = useState('');
  const [editing, setEditing] = useState<{ username: string; field: 'email' | 'password' } | null>(null);
  useEffect(() => { let active = true; request<AdminUser[]>(usersPath(offset)).then((data) => { if (active) setUsers(data); }).catch((e) => { if (active) setError(errorMessage(e)); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [offset]);
  const act = async (username: string, action: 'activate' | 'deactivate' | 'email' | 'password', body?: unknown) => {
    if (action === 'deactivate' && !window.confirm(t.deactivateConfirm)) return;
    setBusyUser(username); setError(''); setNotice('');
    try {
      await request(`/admin/users/${encodeURIComponent(username)}/${action}`, { method: 'PATCH', ...(body ? { body: json(body) } : {}) });
      setUsers(await request<AdminUser[]>(usersPath(offset)));
      setEditing(null); setNotice(t.success);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyUser(''); }
  };
  return <section className="admin-page"><PageTitle eyebrow={t.admin} title={t.users} />
    {error && <Notice>{error}</Notice>}{notice && <Notice kind="success">{notice}</Notice>}
    {loading ? <Loading /> : users.length ? <div className="users-table"><div className="table-head"><span>{t.username}</span><span>{t.status}</span><span>{t.adminActions}</span></div>{users.map(({ username, is_active, is_superuser }) => <div className="user-row" key={username}><strong>{username}</strong><span className={is_active ? 'status-on' : 'status-off'}>{is_active ? t.accountActive : t.accountInactive}</span><div className="user-actions">{is_active ? !is_superuser && <button className="small-button" disabled={busyUser === username} onClick={() => void act(username, 'deactivate')}>{t.deactivateUser}</button> : <button className="small-button" disabled={busyUser === username} onClick={() => void act(username, 'activate')}>{t.activateUser}</button>}<button className="small-button" disabled={busyUser === username} onClick={() => setEditing({ username, field: 'email' })}>{t.changeEmail}</button><button className="small-button" disabled={busyUser === username} onClick={() => setEditing({ username, field: 'password' })}>{t.adminPassword}</button></div>{editing?.username === username && <form className="admin-edit-form" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const value = String(data.get('value') ?? ''); void act(username, editing.field, editing.field === 'email' ? { new_email: value } : { new_password: value }); }}><Field label={editing.field === 'email' ? t.newEmail : t.newPassword} name="value" type={editing.field === 'email' ? 'email' : 'password'} required autoComplete="off" /><button className="button primary" disabled={busyUser === username}>{t.save}</button><button className="button secondary" type="button" onClick={() => setEditing(null)}>{t.cancel}</button></form>}</div>)}</div> : <EmptyState title={t.noUsers} />}
    {!loading && (offset > 0 || users.length === USERS_PAGE_SIZE) && <nav className="pagination" aria-label={t.pagination}><button className="button secondary" disabled={offset === 0} onClick={() => { setLoading(true); setOffset((value) => Math.max(0, value - USERS_PAGE_SIZE)); }}>{t.previous}</button><span>{t.page} {number(offset / USERS_PAGE_SIZE + 1)}</span><button className="button secondary" disabled={users.length < USERS_PAGE_SIZE} onClick={() => { setLoading(true); setOffset((value) => value + USERS_PAGE_SIZE); }}>{t.next}</button></nav>}
  </section>;
}

function ExplorePage() {
  const { t } = usePreferences(); const [username, setUsername] = useState(''); const navigate = useNavigate();
  return <section className="narrow-page"><Link className="back-link" to="/">← {t.back}</Link><section className="form-card"><p className="eyebrow">{t.shared}</p><h1>{t.explore}</h1><form className="form-stack" onSubmit={(e) => { e.preventDefault(); navigate(`/explore/${encodeURIComponent(username)}`); }}><Field label={t.searchUser} value={username} onChange={(e) => setUsername(e.target.value)} required /><button className="button primary">{t.search} →</button></form></section></section>;
}
function PublicWishlists() {
  const { username = '' } = useParams(); const { t, number } = usePreferences(); const [lists, setLists] = useState<Wishlist[]>([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true); const [offset, setOffset] = useState(0); const [revision, setRevision] = useState(0);
  useEffect(() => { const controller = new AbortController(); void request<Wishlist[]>(toPath(username, offset), { signal: controller.signal }).then(setLists).catch((e) => { if (e.name !== 'AbortError') setError(errorMessage(e)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [username, offset, revision]);
  return <section className="dashboard"><Link className="back-link" to="/explore">← {t.explore}</Link><PageTitle eyebrow={t.shared} title={username} />{error && <Notice>{error}</Notice>}{loading ? <Loading /> : lists.filter((list) => list.is_public && !list.is_archived).length ? <div className="wishlist-grid">{lists.filter((list) => list.is_public && !list.is_archived).map((list, index) => <WishlistCard key={list.uuid} list={list} index={index} onChange={() => setRevision((value) => value + 1)} />)}</div> : <EmptyState title={t.empty} />}{!loading && (offset > 0 || lists.length === 20) && <nav className="pagination" aria-label={t.pagination}><button className="button secondary" disabled={offset === 0} onClick={() => { setLoading(true); setOffset((value) => Math.max(0, value - 20)); }}>{t.previous}</button><span>{t.page} {number(offset / 20 + 1)}</span><button className="button secondary" disabled={lists.length < 20} onClick={() => { setLoading(true); setOffset((value) => value + 20); }}>{t.next}</button></nav>}</section>;
}
function EmptyState({ title, onCreate }: { title: string; onCreate?: () => void }) { const { t } = usePreferences(); return <div className="empty-state"><span className="empty-icon">✧</span><h2>{title}</h2>{onCreate && <button className="button secondary" onClick={onCreate}>{t.createWishlist}</button>}</div>; }
function Field(props: { label: string; name?: string; type?: string; value?: string; defaultValue?: string; onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean; autoComplete?: string; pattern?: string; maxLength?: number; min?: string; max?: string; inputMode?: 'numeric' | 'text' }) { const { label, ...input } = props; return <label className="field"><span>{label}</span><input aria-label={label} {...input} /></label>; }
function NotFound() { const { t } = usePreferences(); return <div className="empty-state"><span className="empty-icon">404</span><h1>{t.notFound}</h1><Link className="button secondary" to="/">{t.back}</Link></div>; }

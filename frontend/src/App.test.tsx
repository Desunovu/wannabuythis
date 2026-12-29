import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { forgetSession, rememberSession } from './api/client';
import { PreferencesProvider } from './i18n';

const wishlistUuid = '11111111-1111-1111-1111-111111111111';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  forgetSession();
  sessionStorage.clear();
  localStorage.clear();
});

it('restores the session once from the cookie and loads a private wishlist with the refreshed token', async () => {
  rememberSession();
  let refreshCalls = 0;
  let refreshRequest: RequestInit | undefined;
  const wishlistAuthHeaders: Array<string | null> = [];
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      refreshRequest = init;
      return new Response(JSON.stringify({ access_token: 'access-new', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      wishlistAuthHeaders.push(headers.get('Authorization'));
      if (headers.get('Authorization') !== 'Bearer access-new') {
        return new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 });
      }
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Secret list',
        items: [],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <StrictMode>
      <PreferencesProvider>
        <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
          <App />
        </MemoryRouter>
      </PreferencesProvider>
    </StrictMode>,
  );

  await expect(screen.findByRole('heading', { name: 'Secret list' })).resolves.toBeInTheDocument();
  expect(refreshCalls).toBe(1);
  expect(refreshRequest).toMatchObject({ method: 'POST', credentials: 'same-origin' });
  expect(refreshRequest?.body).toBeUndefined();
  expect(wishlistAuthHeaders).toEqual(['Bearer access-new']);
  expect(sessionStorage.getItem('wbt-refresh')).toBeNull();
  expect(localStorage.getItem('wbt-refresh')).toBeNull();
});

it('does not offer deactivation for administrator accounts', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access-admin', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'root', email: 'root@example.com', is_active: true, is_superuser: true }), { status: 200 });
    }
    if (input === '/api/admin/users?limit=20&offset=0') {
      return new Response(JSON.stringify([
        { username: 'alice', is_active: true, is_superuser: false },
        { username: 'root', is_active: true, is_superuser: true },
      ]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <StrictMode>
      <PreferencesProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <App />
        </MemoryRouter>
      </PreferencesProvider>
    </StrictMode>,
  );

  const adminRow = (await screen.findByText('root')).closest<HTMLElement>('.user-row');
  const userRow = screen.getByText('alice').closest<HTMLElement>('.user-row');
  expect(within(adminRow!).queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
  expect(within(userRow!).getByRole('button', { name: 'Deactivate' })).toBeInTheDocument();
});

it('redirects a guest from a protected page to sign in', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Sign in' })).resolves.toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('denies the admin page to an authenticated non-admin without loading admin data', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access-user', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('You do not have access to this page.');
  expect(fetchMock.mock.calls.some(([input]) => String(input).startsWith('/api/admin/'))).toBe(false);
});

it('reads the auth mode and activation link from the router location', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/auth?mode=register']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Create account' })).resolves.toBeInTheDocument();
  cleanup();

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/activate?username=alice&token=token-1']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Activate account' })).resolves.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Activate account' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Resend activation email' })).toBeInTheDocument();
  expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('activates an account from the email link and signs in without a password', async () => {
  const activatedUser = { username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false };
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    requests.push({ url: input, init });
    if (input === '/api/auth/activate') {
      return new Response(JSON.stringify({ access_token: 'access-activate', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify(activatedUser), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/activate?username=alice&token=token-1']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  fireEvent.click(await screen.findByRole('button', { name: 'Activate account' }));
  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();

  const activateRequest = requests.find(({ url }) => url === '/api/auth/activate');
  expect(activateRequest?.init?.method).toBe('POST');
  expect(JSON.parse(String(activateRequest?.init?.body))).toEqual({ username: 'alice', token: 'token-1' });
  const meRequest = requests.find(({ url }) => url === '/api/users/me');
  expect(new Headers(meRequest?.init?.headers).get('Authorization')).toBe('Bearer access-activate');
  expect(requests.some(({ url }) => url === '/api/auth/login')).toBe(false);
  expect(localStorage.getItem('wbt-has-session')).toBe('1');
});

it('resends the activation link by username without asking for a password', async () => {
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    if (input === '/api/auth/resend-activation') {
      expect(init?.method).toBe('POST');
      expect(JSON.parse(String(init?.body))).toEqual({ username: 'alice' });
      return new Response(null, { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/activate?username=alice']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Check your email for an activation link.')).resolves.toBeInTheDocument();
  expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Resend activation email' }));

  await expect(screen.findByRole('status')).resolves.toHaveTextContent(
    'If the account can receive a new activation link, it has been sent.',
  );
  expect(fetchMock).toHaveBeenCalledWith('/api/auth/resend-activation', expect.objectContaining({ method: 'POST' }));
});

it('asks for a username when resending an activation link without one in the link', async () => {
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    if (input === '/api/auth/resend-activation') {
      expect(JSON.parse(String(init?.body))).toEqual({ username: 'bob' });
      return new Response(null, { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/activate']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Activate account' })).resolves.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'bob' } });
  fireEvent.submit(screen.getByLabelText('Username').closest('form')!);

  await expect(screen.findByRole('status')).resolves.toHaveTextContent(
    'If the account can receive a new activation link, it has been sent.',
  );
});

it("resets pagination and reloads when navigating to another user's page", async () => {
  const makeWishlist = (uuid: string, ownerUsername: string, name: string) => ({
    uuid,
    owner_username: ownerUsername,
    name,
    items: [],
    is_archived: false,
    is_public: true,
    created_at: '2026-01-01T00:00:00Z',
  });
  const aliceLists = Array.from({ length: 20 }, (_, index) =>
    makeWishlist(`00000000-0000-0000-0000-${String(index).padStart(12, '0')}`, 'alice', `Alice list ${index}`),
  );
  const requestedPaths: string[] = [];
  const fetchMock = vi.fn(async (input: string) => {
    requestedPaths.push(input);
    if (input === '/api/wishlists/user/alice?limit=20&offset=0') {
      return new Response(JSON.stringify(aliceLists), { status: 200 });
    }
    if (input === '/api/wishlists/user/alice?limit=20&offset=20') {
      return new Response(
        JSON.stringify([makeWishlist('00000000-0000-0000-0000-000000000020', 'alice', 'Alice page two')]),
        { status: 200 },
      );
    }
    if (input === '/api/wishlists/user/bob?limit=20&offset=0') {
      return new Response(
        JSON.stringify([makeWishlist('00000000-0000-0000-0000-000000000021', 'bob', 'Bob list')]),
        { status: 200 },
      );
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  function GoToBob() {
    const navigate = useNavigate();
    return <button onClick={() => navigate('/users/bob')}>Go to Bob</button>;
  }

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/users/alice']}>
        <App />
        <GoToBob />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Alice list 0')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await expect(screen.findByText('Alice page two')).resolves.toBeInTheDocument();
  expect(screen.getByText('Page 2')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Go to Bob' }));
  await expect(screen.findByText('Bob list')).resolves.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'bob' })).toBeInTheDocument();
  expect(requestedPaths).toContain('/api/wishlists/user/bob?limit=20&offset=0');
  expect(requestedPaths).not.toContain('/api/wishlists/user/bob?limit=20&offset=20');
});

it('resets pagination when the active wishlist tab is clicked and ignores repeated clicks on its first page', async () => {
  rememberSession();
  const makeWishlist = (uuid: string, name: string) => ({
    uuid,
    owner_username: 'alice',
    name,
    items: [],
    is_archived: false,
    is_public: false,
    created_at: '2026-01-01T00:00:00Z',
  });
  const firstPage = Array.from({ length: 20 }, (_, index) =>
    makeWishlist(`00000000-0000-0000-0000-${String(index).padStart(12, '0')}`, `List ${index}`),
  );
  const requestedPaths: string[] = [];
  const fetchMock = vi.fn(async (input: string) => {
    requestedPaths.push(input);
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify(firstPage), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=20') {
      return new Response(JSON.stringify([makeWishlist('00000000-0000-0000-0000-000000000020', 'Page two list')]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('List 0')).resolves.toBeInTheDocument();
  const firstPageRequests = () => requestedPaths.filter((path) => path === '/api/wishlists/?limit=20&offset=0').length;
  expect(firstPageRequests()).toBe(1);

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await expect(screen.findByText('Page two list')).resolves.toBeInTheDocument();
  expect(screen.getByText('Page 2')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'My wishlists' }));
  await expect(screen.findByText('List 0')).resolves.toBeInTheDocument();
  expect(screen.getByText('Page 1')).toBeInTheDocument();
  expect(firstPageRequests()).toBe(2);

  fireEvent.click(screen.getByRole('button', { name: 'My wishlists' }));
  expect(firstPageRequests()).toBe(2);
});

it('returns to sign in with a notice when an active session expires', async () => {
  rememberSession();
  let refreshCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      if (refreshCalls === 1) {
        return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
      }
      return new Response(JSON.stringify({ detail: 'Invalid refresh token' }), { status: 401 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    if (input === '/api/wishlists/archived?limit=20&offset=0') {
      return new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Archived' }));

  await expect(screen.findByRole('heading', { name: 'Sign in' })).resolves.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Your session has ended. Please sign in again.');
  expect(screen.queryByRole('heading', { name: 'My wishlists' })).not.toBeInTheDocument();
});

it.each([
  { kind: 'private', isPublic: false, isArchived: false },
  { kind: 'archived public', isPublic: true, isArchived: true },
])('does not show a $kind wishlist from route state to a guest', async ({ isPublic, isArchived }) => {
  const fetchMock = vi.fn(async () => new Response(null, { status: 404 }));
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[{
        pathname: `/wishlists/${wishlistUuid}`,
        state: { wishlist: {
          uuid: wishlistUuid,
          owner_username: 'alice',
          name: 'Secret list',
          items: [],
          is_archived: isArchived,
          is_public: isPublic,
          created_at: '2026-01-01T00:00:00Z',
        } },
      }]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('The requested information was not found.');
  expect(screen.queryByText('Secret list')).not.toBeInTheDocument();
});

it('does not restart session restoration on navigation', async () => {
  rememberSession();
  let refreshCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  fireEvent.click(screen.getByRole('link', { name: 'Account settings' }));
  await expect(screen.findByRole('heading', { name: 'alice' })).resolves.toBeInTheDocument();
  expect(refreshCalls).toBe(1);
});

it('keeps the refreshed access token when refreshing the user after a password change', async () => {
  rememberSession();
  let refreshCalls = 0;
  let meCalls = 0;
  let emailAuthorization: string | null = null;
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const authorization = new Headers(init?.headers).get('Authorization');
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      return new Response(JSON.stringify({
        access_token: refreshCalls === 1 ? 'access-old' : 'access-new',
        token_type: 'bearer',
      }), { status: 200 });
    }
    if (input === '/api/users/me') {
      meCalls++;
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/users/me/password') {
      return authorization === 'Bearer access-old'
        ? new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 })
        : new Response(null, { status: 200 });
    }
    if (input === '/api/users/me/email') {
      emailAuthorization = authorization;
      return new Response(null, { status: 202 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'alice' })).resolves.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'old-password' } });
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'new-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
  await waitFor(() => expect(meCalls).toBe(2));
  fireEvent.change(screen.getByLabelText('New email'), { target: { value: 'new@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Change email' }));
  await waitFor(() => expect(emailAuthorization).toBe('Bearer access-new'));
});

it('shows a retryable error instead of the empty state when wishlists fail to load', async () => {
  rememberSession();
  let listCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      listCalls++;
      if (listCalls === 1) return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
      return new Response(JSON.stringify([{
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Recovered list',
        items: [],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(screen.queryByText('Nothing here yet. Add something you love.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByText('Recovered list')).resolves.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(listCalls).toBe(2);
});

it('reloads the dashboard after creating a wishlist', async () => {
  rememberSession();
  let listCalls = 0;
  const existing = {
    uuid: wishlistUuid,
    owner_username: 'alice',
    name: 'Existing list',
    items: [],
    is_archived: false,
    is_public: false,
    created_at: '2026-01-01T00:00:00Z',
  };
  const created = { ...existing, uuid: '22222222-2222-2222-2222-222222222222', name: 'Birthday' };
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      listCalls++;
      return new Response(JSON.stringify(listCalls === 1 ? [existing] : [existing, created]), { status: 200 });
    }
    if (input === '/api/wishlists/create') {
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Existing list')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /New wishlist/ }));
  fireEvent.change(screen.getByLabelText('Wishlist name'), { target: { value: 'Birthday' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create wishlist' }));
  await expect(screen.findByText('Birthday')).resolves.toBeInTheDocument();
  expect(listCalls).toBe(2);
});

it('shows status badges on wishlist cards without owner action buttons', async () => {
  rememberSession();
  const base = {
    owner_username: 'alice',
    items: [],
    created_at: '2026-01-01T00:00:00Z',
  };
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([
        { ...base, uuid: wishlistUuid, name: 'Existing list', is_archived: false, is_public: false },
        { ...base, uuid: '22222222-2222-2222-2222-222222222222', name: 'Archived list', is_archived: true, is_public: true },
      ]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  const privateCard = (await screen.findByText('Existing list')).closest('article')!;
  expect(within(privateCard).getByText('Private')).toBeInTheDocument();
  expect(within(privateCard).queryByText('Archived')).not.toBeInTheDocument();
  const archivedCard = screen.getByText('Archived list').closest('article')!;
  expect(within(archivedCard).getByText('Public')).toBeInTheDocument();
  expect(within(archivedCard).getByText('Archived')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Make public' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument();
});

it('lets the owner toggle visibility and archive from the wishlist page', async () => {
  rememberSession();
  let isPublic = false;
  let isArchived = false;
  let visibilityCalls = 0;
  let archiveCalls = 0;
  let unarchiveCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items: [],
        is_archived: isArchived,
        is_public: isPublic,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    if (input === `/api/wishlists/set-visibility/${wishlistUuid}`) {
      visibilityCalls++;
      isPublic = true;
      return new Response(null, { status: 204 });
    }
    if (input === `/api/wishlists/archive/${wishlistUuid}`) {
      archiveCalls++;
      isArchived = true;
      return new Response(null, { status: 204 });
    }
    if (input === `/api/wishlists/unarchive/${wishlistUuid}`) {
      unarchiveCalls++;
      isArchived = false;
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Wish list' })).resolves.toBeInTheDocument();
  expect(screen.getByText('Private')).toBeInTheDocument();
  expect(screen.queryByText('Archived')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Make public' }));
  await expect(screen.findByRole('button', { name: 'Make private' })).resolves.toBeInTheDocument();
  expect(screen.getByText('Public')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  expect(visibilityCalls).toBe(1);

  fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
  await expect(screen.findByRole('button', { name: 'Restore' })).resolves.toBeInTheDocument();
  expect(screen.getByText('Archived')).toBeInTheDocument();
  expect(archiveCalls).toBe(1);

  fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
  await expect(screen.findByRole('button', { name: 'Archive' })).resolves.toBeInTheDocument();
  expect(screen.queryByText('Archived')).not.toBeInTheDocument();
  expect(unarchiveCalls).toBe(1);
});

it('shows an error and re-enables the visibility action when it fails', async () => {
  rememberSession();
  let visibilityCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items: [],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    if (input === `/api/wishlists/set-visibility/${wishlistUuid}`) {
      visibilityCalls++;
      return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Wish list' })).resolves.toBeInTheDocument();
  const button = screen.getByRole('button', { name: 'Make public' });
  fireEvent.click(button);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(button).toBeEnabled();
  expect(button).toHaveTextContent('Make public');
  expect(visibilityCalls).toBe(1);
});

it('shows only public active wishlists on a public profile', async () => {
  const base = {
    owner_username: 'alice',
    items: [],
    created_at: '2026-01-01T00:00:00Z',
  };
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/wishlists/user/alice?limit=20&offset=0') {
      return new Response(JSON.stringify([
        { ...base, uuid: wishlistUuid, name: 'Public list', is_archived: false, is_public: true },
        { ...base, uuid: '22222222-2222-2222-2222-222222222222', name: 'Private list', is_archived: false, is_public: false },
        { ...base, uuid: '33333333-3333-3333-3333-333333333333', name: 'Archived list', is_archived: true, is_public: true },
      ]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/users/alice']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Public list')).resolves.toBeInTheDocument();
  expect(screen.getByText('Public')).toBeInTheDocument();
  expect(screen.queryByText('Private list')).not.toBeInTheDocument();
  expect(screen.queryByText('Archived list')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Make public' })).not.toBeInTheDocument();
});

it('shows a retryable error instead of the empty state when public wishlists fail to load', async () => {
  let listCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/wishlists/user/alice?limit=20&offset=0') {
      listCalls++;
      if (listCalls === 1) return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
      return new Response(JSON.stringify([{
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Public list',
        items: [],
        is_archived: false,
        is_public: true,
        created_at: '2026-01-01T00:00:00Z',
      }]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/users/alice']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(screen.queryByText('Nothing here yet. Add something you love.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByText('Public list')).resolves.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(listCalls).toBe(2);
});

it('shows a retryable error instead of the empty users state in the admin page', async () => {
  rememberSession();
  let listCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'root', email: 'root@example.com', is_active: true, is_superuser: true }), { status: 200 });
    }
    if (input === '/api/admin/users?limit=20&offset=0') {
      listCalls++;
      if (listCalls === 1) return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
      return new Response(JSON.stringify([{ username: 'alice', is_active: true, is_superuser: false }]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(screen.queryByText('No users found')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByText('alice')).resolves.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(listCalls).toBe(2);
});

it('shows a retryable error when the session cannot be restored on start', async () => {
  rememberSession();
  let refreshCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      if (refreshCalls === 1) throw new TypeError('offline');
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Could not reach the server. Check your connection and try again.');
  expect(screen.queryByRole('heading', { name: 'A little list of things that make you happy.' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();
  expect(refreshCalls).toBe(2);
});

it('copies the public wishlist link, falls back without the Clipboard API, and reports failures', async () => {
  rememberSession();
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
  vi.stubGlobal('navigator', { language: 'en', clipboard: { writeText } });
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Shared list',
        items: [],
        is_archived: false,
        is_public: true,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    if (input === `/api/wishlists/set-visibility/${wishlistUuid}` && init?.method === 'POST') {
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Shared list' })).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  await expect(screen.findByRole('status')).resolves.toHaveTextContent('Link copied');
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/wishlists/${wishlistUuid}`);

  fireEvent.click(screen.getByRole('button', { name: 'Make private' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Copy link' })).toBeEnabled());
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Could not copy the link');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();

  const execCommand = vi.fn(() => true);
  Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });
  vi.stubGlobal('navigator', { language: 'en' });
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await expect(screen.findByRole('status')).resolves.toHaveTextContent('Link copied');
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  } finally {
    delete (document as { execCommand?: unknown }).execCommand;
  }
});

it('shows a retryable error when a wishlist fails to load and hides the add action from guests', async () => {
  let loadCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === `/api/wishlists/${wishlistUuid}`) {
      loadCalls++;
      if (loadCalls === 1) return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Shared list',
        items: [],
        is_archived: false,
        is_public: true,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByRole('heading', { name: 'Shared list' })).resolves.toBeInTheDocument();
  expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
  expect(screen.queryByText('Nothing here yet. Add something you love.')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add an item' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
  expect(loadCalls).toBe(2);
});

it('creates a wishlist from the archive empty state and returns to the active lists', async () => {
  rememberSession();
  let listCalls = 0;
  const existing = {
    uuid: wishlistUuid,
    owner_username: 'alice',
    name: 'Existing list',
    items: [],
    is_archived: false,
    is_public: false,
    created_at: '2026-01-01T00:00:00Z',
  };
  const created = { ...existing, uuid: '22222222-2222-2222-2222-222222222222', name: 'Birthday' };
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      listCalls++;
      return new Response(JSON.stringify(listCalls === 1 ? [existing] : [existing, created]), { status: 200 });
    }
    if (input === '/api/wishlists/archived?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    if (input === '/api/wishlists/create') {
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Existing list')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Archived' }));
  await expect(screen.findByRole('heading', { name: 'Your archive is empty.' })).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'New wishlist' }));
  fireEvent.change(screen.getByLabelText('Wishlist name'), { target: { value: 'Birthday' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create wishlist' }));
  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();
  await expect(screen.findByText('Birthday')).resolves.toBeInTheDocument();
});

it('shows the retryable startup error on protected pages instead of redirecting to sign in', async () => {
  rememberSession();
  let refreshCalls = 0;
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      if (refreshCalls === 1) throw new TypeError('offline');
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Could not reach the server. Check your connection and try again.');
  expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await expect(screen.findByRole('heading', { name: 'alice' })).resolves.toBeInTheDocument();
  expect(refreshCalls).toBe(2);
});

it('keeps sign-in available when session restore fails and clears the startup error after login', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') throw new TypeError('offline');
    if (input === '/api/auth/login') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/auth']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Sign in' })).resolves.toBeInTheDocument();
  expect(screen.queryByText('Could not reach the server. Check your connection and try again.')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'alice' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.submit(screen.getByLabelText('Username').closest('form')!);
  await expect(screen.findByRole('heading', { name: 'My wishlists' })).resolves.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('keeps public routes available when session restore fails', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') throw new TypeError('offline');
    if (input === '/api/wishlists/user/alice?limit=20&offset=0') {
      return new Response(JSON.stringify([{
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Public list',
        items: [],
        is_archived: false,
        is_public: true,
        created_at: '2026-01-01T00:00:00Z',
      }]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/users/alice']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'alice' })).resolves.toBeInTheDocument();
  await expect(screen.findByText('Public list')).resolves.toBeInTheDocument();
  await waitFor(() => expect(screen.queryByLabelText('Loading…')).not.toBeInTheDocument());
  expect(screen.queryByText('Could not reach the server. Check your connection and try again.')).not.toBeInTheDocument();
});

it('shows the add action for the owner of an empty wishlist', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Empty list',
        items: [],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByRole('heading', { name: 'Empty list' })).resolves.toBeInTheDocument();
  expect(screen.getByText('Nothing here yet. Add something you love.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add an item' }));
  expect(screen.getByLabelText('What are you wishing for?')).toBeInTheDocument();
});

it('gives the item remove button an accessible name for the owner', async () => {
  rememberSession();
  const itemUuid = '33333333-3333-3333-3333-333333333333';
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items: [{
          uuid: itemUuid,
          wishlist_uuid: wishlistUuid,
          name: 'Book',
          quantity: 1,
          measurement_unit: 'piece',
          priority: 2,
          is_purchased: false,
          created_at: '2026-01-01T00:00:00Z',
        }],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Book')).resolves.toBeInTheDocument();
  const removeButton = screen.getByRole('button', { name: 'Remove' });
  expect(removeButton).toHaveAttribute('title', 'Remove');
  expect(removeButton).toHaveTextContent('×');
});

it('filters wishlist items by purchase status', async () => {
  rememberSession();
  const items = [
    {
      uuid: '33333333-3333-3333-3333-333333333333',
      wishlist_uuid: wishlistUuid,
      name: 'Book',
      quantity: 1,
      measurement_unit: 'piece',
      priority: 2,
      is_purchased: true,
      created_at: '2026-01-01T00:00:00Z',
    },
    {
      uuid: '44444444-4444-4444-4444-444444444444',
      wishlist_uuid: wishlistUuid,
      name: 'Lamp',
      quantity: 1,
      measurement_unit: 'piece',
      priority: 2,
      is_purchased: false,
      created_at: '2026-01-02T00:00:00Z',
    },
  ];
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items,
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Book')).resolves.toBeInTheDocument();
  expect(screen.getByText('Lamp')).toBeInTheDocument();
  const group = screen.getByRole('group', { name: 'Purchase status' });

  fireEvent.click(within(group).getByRole('button', { name: 'Not purchased' }));
  expect(screen.getByText('Lamp')).toBeInTheDocument();
  expect(screen.queryByText('Book')).not.toBeInTheDocument();
  expect(screen.getByText('2 items')).toBeInTheDocument();

  fireEvent.click(within(group).getByRole('button', { name: 'Purchased' }));
  expect(screen.getByText('Book')).toBeInTheDocument();
  expect(screen.queryByText('Lamp')).not.toBeInTheDocument();

  fireEvent.click(within(group).getByRole('button', { name: 'All' }));
  expect(screen.getByText('Book')).toBeInTheDocument();
  expect(screen.getByText('Lamp')).toBeInTheDocument();
});

it('sorts wishlist items by priority and date', async () => {
  rememberSession();
  const item = (uuid: string, name: string, priority: number, day: number, isPurchased = false) => ({
    uuid,
    wishlist_uuid: wishlistUuid,
    name,
    quantity: 1,
    measurement_unit: 'piece',
    priority,
    is_purchased: isPurchased,
    created_at: `2026-01-0${day}T00:00:00Z`,
  });
  const items = [
    item('33333333-3333-3333-3333-333333333333', 'Book', 2, 1),
    item('44444444-4444-4444-4444-444444444444', 'Lamp', 3, 2),
    item('55555555-5555-5555-5555-555555555555', 'Mug', 1, 3, true),
    item('66666666-6666-6666-6666-666666666666', 'Pen', 3, 4),
  ];
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items,
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Book')).resolves.toBeInTheDocument();
  const itemOrder = () => screen.getAllByRole('article').map((row) => row.querySelector('strong')?.textContent);
  const sortGroup = screen.getByRole('group', { name: 'Sort items' });
  expect(within(sortGroup).getByRole('button', { name: 'By priority' })).toHaveAttribute('aria-pressed', 'true');
  expect(itemOrder()).toEqual(['Lamp', 'Pen', 'Book', 'Mug']);

  fireEvent.click(within(sortGroup).getByRole('button', { name: 'By date' }));
  expect(within(sortGroup).getByRole('button', { name: 'By date' })).toHaveAttribute('aria-pressed', 'true');
  expect(itemOrder()).toEqual(['Book', 'Lamp', 'Mug', 'Pen']);

  fireEvent.click(screen.getByRole('button', { name: 'Not purchased' }));
  expect(itemOrder()).toEqual(['Book', 'Lamp', 'Pen']);

  fireEvent.click(within(sortGroup).getByRole('button', { name: 'By priority' }));
  expect(itemOrder()).toEqual(['Lamp', 'Pen', 'Book']);
});

it('shows a filter-specific empty state instead of the empty wishlist state', async () => {
  rememberSession();
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items: [{
          uuid: '33333333-3333-3333-3333-333333333333',
          wishlist_uuid: wishlistUuid,
          name: 'Lamp',
          quantity: 1,
          measurement_unit: 'piece',
          priority: 2,
          is_purchased: false,
          created_at: '2026-01-01T00:00:00Z',
        }],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Lamp')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Purchased' }));
  expect(screen.getByText('No items in this filter.')).toBeInTheDocument();
  expect(screen.queryByText('Nothing here yet. Add something you love.')).not.toBeInTheDocument();
});

it('updates the filtered list after toggling purchase status', async () => {
  rememberSession();
  const book = {
    uuid: '33333333-3333-3333-3333-333333333333',
    wishlist_uuid: wishlistUuid,
    name: 'Book',
    quantity: 1,
    measurement_unit: 'piece',
    priority: 2,
    is_purchased: true,
    created_at: '2026-01-01T00:00:00Z',
  };
  const lamp = {
    uuid: '44444444-4444-4444-4444-444444444444',
    wishlist_uuid: wishlistUuid,
    name: 'Lamp',
    quantity: 1,
    measurement_unit: 'piece',
    priority: 2,
    is_purchased: false,
    created_at: '2026-01-02T00:00:00Z',
  };
  const items = [book, lamp];
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'Wish list',
        items,
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    if (input === `/api/wishlists/mark-item-as-purchased/${wishlistUuid}`) {
      lamp.is_purchased = true;
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Book')).resolves.toBeInTheDocument();
  const group = screen.getByRole('group', { name: 'Purchase status' });
  fireEvent.click(within(group).getByRole('button', { name: 'Not purchased' }));
  expect(screen.getByText('Lamp')).toBeInTheDocument();
  expect(screen.queryByText('Book')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Mark purchased' }));
  await waitFor(() => expect(screen.queryByText('Lamp')).not.toBeInTheDocument());
  expect(screen.getByText('No items in this filter.')).toBeInTheDocument();

  fireEvent.click(within(group).getByRole('button', { name: 'Purchased' }));
  expect(screen.getByText('Book')).toBeInTheDocument();
  expect(screen.getByText('Lamp')).toBeInTheDocument();
});

it('resets the purchase filter and item sort when switching wishlists', async () => {
  rememberSession();
  const secondUuid = '22222222-2222-2222-2222-222222222222';
  const item = (uuid: string, listUuid: string, name: string, isPurchased: boolean) => ({
    uuid,
    wishlist_uuid: listUuid,
    name,
    quantity: 1,
    measurement_unit: 'piece',
    priority: 2,
    is_purchased: isPurchased,
    created_at: '2026-01-01T00:00:00Z',
  });
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 });
    }
    if (input === `/api/wishlists/${wishlistUuid}`) {
      return new Response(JSON.stringify({
        uuid: wishlistUuid,
        owner_username: 'alice',
        name: 'First list',
        items: [
          item('33333333-3333-3333-3333-333333333333', wishlistUuid, 'Book', true),
          item('44444444-4444-4444-4444-444444444444', wishlistUuid, 'Lamp', false),
        ],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    if (input === `/api/wishlists/${secondUuid}`) {
      return new Response(JSON.stringify({
        uuid: secondUuid,
        owner_username: 'alice',
        name: 'Second list',
        items: [
          item('55555555-5555-5555-5555-555555555555', secondUuid, 'Mug', true),
          item('66666666-6666-6666-6666-666666666666', secondUuid, 'Pen', false),
        ],
        is_archived: false,
        is_public: false,
        created_at: '2026-01-01T00:00:00Z',
      }), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  function GoToSecond() {
    const navigate = useNavigate();
    return <button onClick={() => navigate(`/wishlists/${secondUuid}`)}>Go to second</button>;
  }

  function GoToFirst() {
    const navigate = useNavigate();
    return <button onClick={() => navigate(`/wishlists/${wishlistUuid}`)}>Go to first</button>;
  }

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={[`/wishlists/${wishlistUuid}`]}>
        <App />
        <GoToSecond />
        <GoToFirst />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('Lamp')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Purchased' }));
  expect(screen.getByText('Book')).toBeInTheDocument();
  expect(screen.queryByText('Lamp')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'By date' }));

  fireEvent.click(screen.getByRole('button', { name: 'Go to second' }));
  await expect(screen.findByText('Pen')).resolves.toBeInTheDocument();
  expect(screen.getByText('Mug')).toBeInTheDocument();
  const secondGroup = screen.getByRole('group', { name: 'Purchase status' });
  expect(within(secondGroup).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  const secondSortGroup = screen.getByRole('group', { name: 'Sort items' });
  expect(within(secondSortGroup).getByRole('button', { name: 'By priority' })).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(screen.getByRole('button', { name: 'Go to first' }));
  await expect(screen.findByText('Lamp')).resolves.toBeInTheDocument();
  expect(screen.getByText('Book')).toBeInTheDocument();
  const firstGroup = screen.getByRole('group', { name: 'Purchase status' });
  expect(within(firstGroup).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  const firstSortGroup = screen.getByRole('group', { name: 'Sort items' });
  expect(within(firstSortGroup).getByRole('button', { name: 'By priority' })).toHaveAttribute('aria-pressed', 'true');
});

it('hides the dashboard welcome strip while loading and when loading fails', async () => {
  rememberSession();
  let resolveList!: (response: Response) => void;
  const fetchMock = vi.fn((input: string) => {
    if (input === '/api/auth/refresh') {
      return Promise.resolve(new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 }));
    }
    if (input === '/api/users/me') {
      return Promise.resolve(new Response(JSON.stringify({ username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false }), { status: 200 }));
    }
    if (input === '/api/wishlists/?limit=20&offset=0') {
      return new Promise<Response>((resolve) => {
        resolveList = resolve;
      });
    }
    return Promise.resolve(new Response(null, { status: 404 }));
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await waitFor(() => expect(resolveList).toBeDefined());
  expect(screen.getByRole('heading', { name: 'My wishlists' })).toBeInTheDocument();
  expect(screen.queryByText(/Wishlists on this page:/)).not.toBeInTheDocument();
  await act(async () => {
    resolveList(new Response(JSON.stringify({ detail: 'boom' }), { status: 500 }));
  });
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(screen.queryByText(/Wishlists on this page:/)).not.toBeInTheDocument();
});

it('lets an admin return to the previous page after a page load error', async () => {
  rememberSession();
  let secondPageCalls = 0;
  const firstPage = Array.from({ length: 20 }, (_, index) => ({
    username: `user-${index}`,
    is_active: true,
    is_superuser: false,
  }));
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/auth/refresh') {
      return new Response(JSON.stringify({ access_token: 'access', token_type: 'bearer' }), { status: 200 });
    }
    if (input === '/api/users/me') {
      return new Response(JSON.stringify({ username: 'root', email: 'root@example.com', is_active: true, is_superuser: true }), { status: 200 });
    }
    if (input === '/api/admin/users?limit=20&offset=0') {
      return new Response(JSON.stringify(firstPage), { status: 200 });
    }
    if (input === '/api/admin/users?limit=20&offset=20') {
      secondPageCalls++;
      return new Response(JSON.stringify({ detail: 'boom' }), { status: 500 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  await expect(screen.findByText('user-0')).resolves.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('boom');
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  await expect(screen.findByText('user-0')).resolves.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(secondPageCalls).toBe(1);
});

it('keeps header controls in a menu that closes on Escape and outside click', async () => {
  localStorage.setItem('wbt-language', 'en');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  const trigger = screen.getByRole('button', { name: 'Menu' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('button', { name: 'РУ' })).not.toBeInTheDocument();
  fireEvent.click(trigger);
  await waitFor(() => expect(screen.queryByLabelText('Loading…')).not.toBeInTheDocument());
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'РУ' })).toBeInTheDocument();
  expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'РУ' }));
  expect(screen.getByRole('button', { name: 'Меню' })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Войти' })).not.toBeInTheDocument();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Войти' })).toBeInTheDocument();
  fireEvent.pointerDown(document.body);
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Войти' })).not.toBeInTheDocument();
});

it('closes the header menu on navigation and keeps it closed when returning', async () => {
  localStorage.setItem('wbt-language', 'en');
  const fetchMock = vi.fn(async (input: string) => {
    if (input === '/api/wishlists/?limit=20&offset=0') return new Response(JSON.stringify([]), { status: 200 });
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);

  function HistoryControls() {
    const navigate = useNavigate();
    return <button onClick={() => navigate(-1)}>Back</button>;
  }

  render(
    <PreferencesProvider>
      <MemoryRouter initialEntries={['/']}>
        <App />
        <HistoryControls />
      </MemoryRouter>
    </PreferencesProvider>,
  );

  const trigger = screen.getByRole('button', { name: 'Menu' });
  fireEvent.click(trigger);
  await waitFor(() => expect(screen.queryByLabelText('Loading…')).not.toBeInTheDocument());
  fireEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' }));
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();

  fireEvent.click(trigger);
  fireEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' }));
  fireEvent.click(trigger);
  fireEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' }));
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
});

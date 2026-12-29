import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activate,
  activateUser,
  addWishlistItem,
  archiveWishlist,
  changePassword,
  changeUserEmail,
  changeUserPassword,
  changeWishlistName,
  confirmEmailChange,
  createWishlist,
  deactivateUser,
  getMe,
  getWishlist,
  getUserWishlists,
  listUsers,
  listWishlists,
  login,
  logout,
  markWishlistItemAsNotPurchased,
  markWishlistItemAsPurchased,
  register,
  removeWishlistItem,
  requestEmailChange,
  resendActivation,
  setWishlistVisibility,
  unarchiveWishlist,
} from './endpoints';

function stubFetch(body: unknown = null, status = body === null ? 204 : 200) {
  const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>(
    async () => new Response(body === null ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Values with spaces and slashes verify that every path parameter is URL-encoded.
const uuid = 'list/1 2';
const encodedUuid = 'list%2F1%202';
const username = 'user/1 2';
const encodedUsername = 'user%2F1%202';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('auth endpoints', () => {
  it('sends login credentials as a form body and returns the token pair', async () => {
    const tokens = { access_token: 'access', token_type: 'bearer' };
    const fetchMock = stubFetch(tokens);
    await expect(login({ username: 'alice', password: 'secret' })).resolves.toEqual(tokens);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/login');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.body).toBeInstanceOf(URLSearchParams);
    expect(Object.fromEntries(init?.body as URLSearchParams)).toEqual({
      username: 'alice',
      password: 'secret',
      grant_type: 'password',
      scope: '',
    });
    expect(new Headers(init?.headers).get('Content-Type')).toBeNull();
  });

  it('sends registration fields as a form body', async () => {
    const fetchMock = stubFetch();
    await register({ username: 'alice', email: 'alice@example.com', password: 'secret' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/register');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBeInstanceOf(URLSearchParams);
    expect(Object.fromEntries(init?.body as URLSearchParams)).toEqual({
      username: 'alice',
      email: 'alice@example.com',
      password: 'secret',
    });
    expect(new Headers(init?.headers).get('Content-Type')).toBeNull();
  });

  it('activates an account with a token and returns the token pair', async () => {
    const tokens = { access_token: 'access', token_type: 'bearer' };
    const fetchMock = stubFetch(tokens);
    await expect(activate({ username: 'alice', token: 'activation-token' })).resolves.toEqual(tokens);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/activate');
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('same-origin');
    expect(typeof init?.body).toBe('string');
    expect(JSON.parse(String(init?.body))).toEqual({
      username: 'alice',
      token: 'activation-token',
    });
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('loads the current user', async () => {
    const user = { username: 'alice', email: 'alice@example.com', is_active: true, is_superuser: false };
    const fetchMock = stubFetch(user);
    await expect(getMe()).resolves.toEqual(user);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/users/me');
  });
});

describe('command endpoints', () => {
  const itemUuid = 'item-1';
  const commandCases: Array<{
    name: string;
    call: () => Promise<void>;
    method: 'POST' | 'PATCH';
    path: string;
    body?: Record<string, unknown>;
  }> = [
    { name: 'logout', call: () => logout(), method: 'POST', path: '/api/auth/logout' },
    {
      name: 'resendActivation',
      call: () => resendActivation({ username: 'alice' }),
      method: 'POST',
      path: '/api/auth/resend-activation',
      body: { username: 'alice' },
    },
    {
      name: 'changePassword',
      call: () => changePassword({ old_password: 'old', new_password: 'new' }),
      method: 'PATCH',
      path: '/api/users/me/password',
      body: { old_password: 'old', new_password: 'new' },
    },
    {
      name: 'requestEmailChange',
      call: () => requestEmailChange({ new_email: 'new@example.com' }),
      method: 'PATCH',
      path: '/api/users/me/email',
      body: { new_email: 'new@example.com' },
    },
    {
      name: 'confirmEmailChange',
      call: () => confirmEmailChange({ code: '12345678' }),
      method: 'POST',
      path: '/api/users/me/email/confirm',
      body: { code: '12345678' },
    },
    {
      name: 'createWishlist',
      call: () => createWishlist({ wishlist_name: 'Wishes', is_public: true }),
      method: 'POST',
      path: '/api/wishlists/create',
      body: { wishlist_name: 'Wishes', is_public: true },
    },
    {
      name: 'changeWishlistName',
      call: () => changeWishlistName(uuid, { new_name: 'Renamed' }),
      method: 'POST',
      path: `/api/wishlists/change-name/${encodedUuid}`,
      body: { new_name: 'Renamed' },
    },
    {
      name: 'archiveWishlist',
      call: () => archiveWishlist(uuid),
      method: 'POST',
      path: `/api/wishlists/archive/${encodedUuid}`,
    },
    {
      name: 'unarchiveWishlist',
      call: () => unarchiveWishlist(uuid),
      method: 'POST',
      path: `/api/wishlists/unarchive/${encodedUuid}`,
    },
    {
      name: 'setWishlistVisibility',
      call: () => setWishlistVisibility(uuid, { is_public: false }),
      method: 'POST',
      path: `/api/wishlists/set-visibility/${encodedUuid}`,
      body: { is_public: false },
    },
    {
      name: 'addWishlistItem',
      call: () => addWishlistItem(uuid, { name: 'Book', quantity: 2, measurement_unit: 'piece', priority: 2 }),
      method: 'POST',
      path: `/api/wishlists/add-item/${encodedUuid}`,
      body: { name: 'Book', quantity: 2, measurement_unit: 'piece', priority: 2 },
    },
    {
      name: 'removeWishlistItem',
      call: () => removeWishlistItem(uuid, { item_uuid: itemUuid }),
      method: 'POST',
      path: `/api/wishlists/remove-item/${encodedUuid}`,
      body: { item_uuid: itemUuid },
    },
    {
      name: 'markWishlistItemAsPurchased',
      call: () => markWishlistItemAsPurchased(uuid, { item_uuid: itemUuid }),
      method: 'POST',
      path: `/api/wishlists/mark-item-as-purchased/${encodedUuid}`,
      body: { item_uuid: itemUuid },
    },
    {
      name: 'markWishlistItemAsNotPurchased',
      call: () => markWishlistItemAsNotPurchased(uuid, { item_uuid: itemUuid }),
      method: 'POST',
      path: `/api/wishlists/mark-item-as-not-purchased/${encodedUuid}`,
      body: { item_uuid: itemUuid },
    },
    {
      name: 'activateUser',
      call: () => activateUser(username),
      method: 'PATCH',
      path: `/api/admin/users/${encodedUsername}/activate`,
    },
    {
      name: 'deactivateUser',
      call: () => deactivateUser(username),
      method: 'PATCH',
      path: `/api/admin/users/${encodedUsername}/deactivate`,
    },
    {
      name: 'changeUserEmail',
      call: () => changeUserEmail(username, { new_email: 'new@example.com' }),
      method: 'PATCH',
      path: `/api/admin/users/${encodedUsername}/email`,
      body: { new_email: 'new@example.com' },
    },
    {
      name: 'changeUserPassword',
      call: () => changeUserPassword(username, { new_password: 'secret' }),
      method: 'PATCH',
      path: `/api/admin/users/${encodedUsername}/password`,
      body: { new_password: 'secret' },
    },
  ];

  it.each(commandCases)('$name sends $method $path', async ({ call, method, path, body }) => {
    const fetchMock = stubFetch();
    await call();
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(path);
    expect(init?.method).toBe(method);
    expect(init?.credentials).toBe('same-origin');
    if (body === undefined) {
      expect(init?.body).toBeUndefined();
      expect(new Headers(init?.headers).get('Content-Type')).toBeNull();
    } else {
      expect(typeof init?.body).toBe('string');
      expect(JSON.parse(String(init?.body))).toEqual(body);
      expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
    }
  });
});

describe('query endpoints', () => {
  it('builds wishlist query strings and encodes parameters', async () => {
    const fetchMock = stubFetch([]);
    await listWishlists();
    await listWishlists({ archived: true, limit: 5, offset: 10 });
    await getWishlist(uuid);
    await getUserWishlists(username);
    await getUserWishlists(username, { limit: 5, offset: 10 });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/wishlists/?limit=20&offset=0',
      '/api/wishlists/archived?limit=5&offset=10',
      `/api/wishlists/${encodedUuid}`,
      `/api/wishlists/user/${encodedUsername}?limit=20&offset=0`,
      `/api/wishlists/user/${encodedUsername}?limit=5&offset=10`,
    ]);
  });

  it('builds admin user query strings', async () => {
    const fetchMock = stubFetch([]);
    await listUsers();
    await listUsers({ limit: 5, offset: 20 });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/admin/users?limit=20&offset=0',
      '/api/admin/users?limit=5&offset=20',
    ]);
  });

  it('forwards request init options', async () => {
    const fetchMock = stubFetch([]);
    const controller = new AbortController();
    await getUserWishlists('alice', { offset: 20 }, { signal: controller.signal });
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.signal).toBe(controller.signal);
  });
});

import { StrictMode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { PreferencesProvider } from './i18n';

const wishlistUuid = '11111111-1111-1111-1111-111111111111';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

it('restores the session once and loads a private wishlist with the refreshed token', async () => {
  sessionStorage.setItem('wbt-refresh', 'refresh-old');
  let refreshCalls = 0;
  const wishlistAuthHeaders: Array<string | null> = [];
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (input === '/api/auth/refresh') {
      refreshCalls++;
      return new Response(JSON.stringify({ access_token: 'access-new', refresh_token: 'refresh-new', token_type: 'bearer' }), { status: 200 });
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
  expect(wishlistAuthHeaders).toEqual(['Bearer access-new']);
  expect(sessionStorage.getItem('wbt-refresh')).toBe('refresh-new');
});

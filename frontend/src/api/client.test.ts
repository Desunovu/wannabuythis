import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, errorMessage, request, setAccessToken, setUnauthorizedHandler } from './client';

afterEach(() => { vi.unstubAllGlobals(); setAccessToken(null); setUnauthorizedHandler(() => {}); sessionStorage.removeItem('wbt-refresh'); });

describe('API request handling', () => {
  it('returns JSON and attaches the in-memory bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ value: 3 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock); setAccessToken('access-value');
    await expect(request<{ value: number }>('/sample')).resolves.toEqual({ value: 3 });
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer access-value');
  });

  it('accepts empty successful responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(request('/sample', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it.each([[401, 'Your session expired or the credentials are incorrect.'], [403, 'You do not have permission to do this.'], [500, 'Server error. Please try again later.']] as const)('normalizes HTTP %s errors', async (status, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'No access' }), { status })));
    await expect(request('/sample')).rejects.toMatchObject({ status, detail: 'No access' });
    try { await request('/sample'); } catch (error) { expect(errorMessage(error)).toBe(message); }
  });

  it('notifies the session when the server returns 401', async () => {
    const onUnauthorized = vi.fn(); setUnauthorizedHandler(onUnauthorized);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 })));
    await expect(request('/sample')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('refreshes an expired access token and retries the original request once', async () => {
    sessionStorage.setItem('wbt-refresh', 'refresh-old'); setAccessToken('access-old');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'access-new', refresh_token: 'refresh-new', token_type: 'bearer' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: 42 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(request<{ value: number }>('/protected')).resolves.toEqual({ value: 42 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toBe('Bearer access-old');
    expect(new Headers(fetchMock.mock.calls[2][1].headers).get('Authorization')).toBe('Bearer access-new');
    expect(sessionStorage.getItem('wbt-refresh')).toBe('refresh-new');
  });

  it('keeps network errors distinguishable from server errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(request('/sample')).rejects.toThrow('offline');
    expect(errorMessage(new TypeError('offline'))).toBe('Network error. Check your internet connection.');
  });

  it('localizes authorization errors in Russian', () => {
    expect(errorMessage(new ApiError(403, 'Forbidden'), 'ru')).toBe('Недостаточно прав для этого действия.');
  });
});

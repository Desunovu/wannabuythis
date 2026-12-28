import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, errorMessage, forgetSession, refreshSession, rememberSession, request, setAccessToken, setUnauthorizedHandler } from './client';

afterEach(() => { vi.unstubAllGlobals(); setAccessToken(null); forgetSession(); setUnauthorizedHandler(() => {}); });

describe('API request handling', () => {
  it('returns JSON and attaches the in-memory bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ value: 3 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock); setAccessToken('access-value');
    await expect(request<{ value: number }>('/sample')).resolves.toEqual({ value: 3 });
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer access-value');
    expect(fetchMock.mock.calls[0][1].credentials).toBe('same-origin');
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

  it('refreshes with the session cookie and retries an expired access token once', async () => {
    setAccessToken('access-old'); rememberSession();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'access-new', token_type: 'bearer' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: 42 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(request<{ value: number }>('/protected')).resolves.toEqual({ value: 42 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer access-old');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/refresh');
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST', credentials: 'same-origin' });
    expect(fetchMock.mock.calls[1][1].body).toBeUndefined();
    expect(fetchMock.mock.calls[2][1].headers.get('Authorization')).toBe('Bearer access-new');
    expect(sessionStorage.getItem('wbt-refresh')).toBeNull();
    expect(localStorage.getItem('wbt-refresh')).toBeNull();
  });

  it('skips the refresh request when there is no session hint', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(refreshSession()).resolves.toEqual({ status: 'missing' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shares one refresh request between concurrent callers', async () => {
    setAccessToken('access-old'); rememberSession();
    let releaseRefresh!: () => void;
    const refreshGate = new Promise<void>((resolve) => { releaseRefresh = resolve; });
    let refreshCalls = 0;
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === '/api/auth/refresh') {
        refreshCalls++;
        await refreshGate;
        return new Response(JSON.stringify({ access_token: 'access-new', token_type: 'bearer' }), { status: 200 });
      }
      const auth = new Headers(init?.headers).get('Authorization');
      if (auth === 'Bearer access-old') return new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 });
      return new Response(JSON.stringify({ auth }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const first = request<{ auth: string }>('/first');
    const second = request<{ auth: string }>('/second');
    await new Promise((resolve) => setTimeout(resolve, 0));
    releaseRefresh();
    await expect(Promise.all([first, second])).resolves.toEqual([{ auth: 'Bearer access-new' }, { auth: 'Bearer access-new' }]);
    expect(refreshCalls).toBe(1);
  });

  it('returns an error outcome when refresh fails transiently', async () => {
    rememberSession();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(refreshSession()).resolves.toEqual({ status: 'error' });
  });

  it('returns error on server failures and rejected on client errors when refreshing', async () => {
    rememberSession();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 })));
    await expect(refreshSession()).resolves.toEqual({ status: 'error' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Invalid refresh token' }), { status: 401 })));
    await expect(refreshSession()).resolves.toEqual({ status: 'rejected' });
    rememberSession();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(null, { status: 429 })));
    await expect(refreshSession()).resolves.toEqual({ status: 'error' });
  });

  it('does not sign out when the refresh fails because of a network error', async () => {
    setAccessToken('access-old'); rememberSession();
    const onUnauthorized = vi.fn(); setUnauthorizedHandler(onUnauthorized);
    const fetchMock = vi.fn((input: string) => input === '/api/auth/refresh'
      ? Promise.reject(new TypeError('offline'))
      : Promise.resolve(new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(request('/protected')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('keeps network errors distinguishable from server errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(request('/sample')).rejects.toThrow('offline');
    expect(errorMessage(new TypeError('offline'))).toBe('Network error. Check your internet connection.');
  });

  it('localizes authorization errors in Russian', () => {
    expect(errorMessage(new ApiError(403, 'Forbidden'), 'ru')).toBe('Недостаточно прав для этого действия.');
  });

  it('localizes rate limit and gateway errors', () => {
    expect(errorMessage(new ApiError(429, undefined), 'en')).toBe('Too many requests. Please try again later.');
    expect(errorMessage(new ApiError(429, 'slow down'), 'ru')).toBe('Слишком много запросов. Попробуйте позже.');
    expect(errorMessage(new ApiError(502, undefined), 'en')).toBe('The server is temporarily unavailable. Please try again later.');
    expect(errorMessage(new ApiError(503, undefined), 'ru')).toBe('Сервис временно недоступен. Попробуйте позже.');
    expect(errorMessage(new ApiError(504, undefined), 'ru')).toBe('Сервер не ответил вовремя. Попробуйте позже.');
  });
});

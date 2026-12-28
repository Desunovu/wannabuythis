import type { components } from './schema';
export type AccessToken = components['schemas']['AccessTokenResponse'];
let accessToken: string | null = null;
let onUnauthorized: (() => void) | undefined;
export type RefreshOutcome =
  | { status: 'refreshed'; tokens: AccessToken }
  | { status: 'missing' }
  | { status: 'rejected' }
  | { status: 'error' };
let refreshInFlight: Promise<RefreshOutcome> | null = null;

// The refresh token lives in an httpOnly cookie, so the browser cannot see it.
// This non-secret hint tells the next page load whether a refresh is worth attempting.
const SESSION_HINT_KEY = 'wbt-has-session';
function hasSessionHint(): boolean {
  try { return localStorage.getItem(SESSION_HINT_KEY) !== null; } catch { return false; }
}
export function rememberSession(): void { try { localStorage.setItem(SESSION_HINT_KEY, '1'); } catch { /* storage may be unavailable */ } }
export function forgetSession(): void { try { localStorage.removeItem(SESSION_HINT_KEY); } catch { /* storage may be unavailable */ } }

export function setAccessToken(token: string | null) { accessToken = token; }
export function setUnauthorizedHandler(handler: () => void) { onUnauthorized = handler; }

export class ApiError extends Error {
  constructor(public status: number, public detail: unknown) {
    super(typeof detail === 'string' ? detail : 'Request failed');
    this.name = 'ApiError';
  }
}

export function refreshSession(): Promise<RefreshOutcome> {
  if (!hasSessionHint()) return Promise.resolve({ status: 'missing' });
  refreshInFlight ??= fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'same-origin',
  })
    .then(async (refreshResponse): Promise<RefreshOutcome> => {
      if (!refreshResponse.ok) {
        if (refreshResponse.status >= 400 && refreshResponse.status < 500 && refreshResponse.status !== 429) {
          forgetSession();
          setAccessToken(null);
          return { status: 'rejected' };
        }
        return { status: 'error' };
      }
      const pair = await refreshResponse.json() as AccessToken;
      setAccessToken(pair.access_token);
      return { status: 'refreshed', tokens: pair };
    })
    .catch((): RefreshOutcome => ({ status: 'error' }))
    .finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !(init.body instanceof URLSearchParams) && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    return fetch(`/api${path}`, { ...init, headers, credentials: 'same-origin' });
  };
  let response = await send(accessToken);
  if (response.status === 401 && !path.startsWith('/auth/')) {
    const outcome = await refreshSession();
    if (outcome.status === 'refreshed') response = await send(accessToken);
    if (response.status === 401 && outcome.status !== 'error') onUnauthorized?.();
  }
  const body = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(response.status, body?.detail ?? body);
  return body as T;
}
export function errorMessage(error: unknown, language?: 'en' | 'ru'): string {
  const lang = language ?? (document.documentElement.lang === 'ru' ? 'ru' : 'en');
  if (error instanceof ApiError) {
    if (lang === 'ru') {
      const localized: Record<number, string> = {
        401: 'Сессия истекла или введены неверные данные.',
        403: 'Недостаточно прав для этого действия.',
        404: 'Запрошенные данные не найдены.',
        409: 'Эти данные уже используются.',
        422: 'Проверьте введенные данные.',
        429: 'Слишком много запросов. Попробуйте позже.',
        500: 'Ошибка сервера. Попробуйте позже.',
        502: 'Сервер временно недоступен. Попробуйте позже.',
        503: 'Сервис временно недоступен. Попробуйте позже.',
        504: 'Сервер не ответил вовремя. Попробуйте позже.',
      };
      return localized[error.status] ?? (error.status >= 500 ? 'Ошибка сервера. Попробуйте позже.' : 'Не удалось выполнить запрос.');
    }
    const messages: Record<number, string> = {
      401: 'Your session expired or the credentials are incorrect.',
      403: 'You do not have permission to do this.',
      404: 'The requested information was not found.',
      409: 'These details are already in use.',
      422: 'Please check the information you entered.',
      429: 'Too many requests. Please try again later.',
      500: 'Server error. Please try again later.',
      502: 'The server is temporarily unavailable. Please try again later.',
      503: 'The service is temporarily unavailable. Please try again later.',
      504: 'The server took too long to respond. Please try again later.',
    };
    if (error.status === 429 || error.status === 502 || error.status === 503 || error.status === 504) return messages[error.status];
    if (typeof error.detail === 'string') return error.detail;
    if (Array.isArray(error.detail)) return error.detail.map((entry) => entry?.msg).filter(Boolean).join(', ');
    if (error.detail && typeof error.detail === 'object' && 'detail' in error.detail) {
      const detail = (error.detail as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
      if (Array.isArray(detail)) return detail.map((entry) => entry?.msg).filter(Boolean).join(', ');
    }
    return messages[error.status] ?? (error.status >= 500 ? 'Server error. Please try again later.' : `Request failed (${error.status}).`);
  }
  if (error instanceof Error && error.name === 'AbortError') return '';
  return lang === 'ru' ? 'Ошибка соединения. Проверьте подключение к интернету.' : 'Network error. Check your internet connection.';
}

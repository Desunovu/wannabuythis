import type { components } from './schema';
export type User = components['schemas']['UserResponse'];
export type AdminUser = components['schemas']['AdminUserResponse'];
export type Wishlist = components['schemas']['WishlistResponse'];
export type WishlistItem = components['schemas']['WishlistItemResponse'];
export type AccessToken = components['schemas']['AccessTokenResponse'];
export type Unit = components['schemas']['MeasurementUnit'];
export type Priority = components['schemas']['Priority'];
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
export const json = (body: unknown): string => JSON.stringify(body);
export const form = (body: Record<string, string>): URLSearchParams => new URLSearchParams(body);

export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (!result.response.ok) throw new ApiError(result.response.status, result.error);
  return result.data as T;
}

export function errorMessage(error: unknown, language?: 'en' | 'ru'): string {
  const lang = language ?? (document.documentElement.lang === 'ru' ? 'ru' : 'en');
  if (error instanceof ApiError) {
    if (lang === 'ru') {
      const localized: Record<number, string> = { 401: 'Сессия истекла или введены неверные данные.', 403: 'Недостаточно прав для этого действия.', 404: 'Запрошенные данные не найдены.', 409: 'Эти данные уже используются.', 422: 'Проверьте введенные данные.', 500: 'Ошибка сервера. Попробуйте позже.' };
      return localized[error.status] ?? 'Не удалось выполнить запрос.';
    }
    if (typeof error.detail === 'string') return error.detail;
    if (Array.isArray(error.detail)) return error.detail.map((entry) => entry?.msg).filter(Boolean).join(', ');
    if (error.detail && typeof error.detail === 'object' && 'detail' in error.detail) {
      const detail = (error.detail as { detail: unknown }).detail;
      if (typeof detail === 'string') return detail;
      if (Array.isArray(detail)) return detail.map((entry) => entry?.msg).filter(Boolean).join(', ');
    }
    const messages = { 401: 'Your session expired or the credentials are incorrect.', 403: 'You do not have permission to do this.', 404: 'The requested information was not found.', 409: 'These details are already in use.', 422: 'Please check the information you entered.', 500: 'Server error. Please try again later.' };
    return messages[error.status as keyof typeof messages] ?? `Request failed (${error.status}).`;
  }
  if (error instanceof Error && error.name === 'AbortError') return '';
  return lang === 'ru' ? 'Ошибка соединения. Проверьте подключение к интернету.' : 'Network error. Check your internet connection.';
}

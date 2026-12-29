import { request, type AccessToken } from './client';
import type { components, operations } from './schema';

export type { AccessToken };
export type User = components['schemas']['UserResponse'];
export type AdminUser = components['schemas']['AdminUserResponse'];
export type Wishlist = components['schemas']['WishlistResponse'];
export type WishlistItem = components['schemas']['WishlistItemResponse'];
export type Unit = components['schemas']['MeasurementUnit'];
export type Priority = components['schemas']['Priority'];

type Schema = components['schemas'];
type QueryOf<K extends keyof operations> = NonNullable<operations[K]['parameters']['query']>;
type WishlistPageQuery = QueryOf<'wishlist_queries_get_current_user_wishlists'>;
type AdminPageQuery = QueryOf<'admin_user_queries_get_users'>;

function queryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

function form(body: object): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  return params;
}

function send(method: 'POST' | 'PATCH', body?: unknown): RequestInit {
  return { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
}

async function command(path: string, init: RequestInit): Promise<void> {
  await request<unknown>(path, init);
}

export function register(body: Schema['Body_register_auth_register_post']): Promise<void> {
  return command('/auth/register', { method: 'POST', body: form(body) });
}

export function login(credentials: Pick<Schema['Body_login_auth_login_post'], 'username' | 'password'>): Promise<AccessToken> {
  return request<AccessToken>('/auth/login', {
    method: 'POST',
    body: form({ ...credentials, grant_type: 'password', scope: '' }),
  });
}

export function logout(): Promise<void> {
  return command('/auth/logout', { method: 'POST' });
}

export function activate(body: Schema['ActivateUserRequest']): Promise<AccessToken> {
  return request<AccessToken>('/auth/activate', send('POST', body));
}

export function resendActivation(body: Schema['ResendActivationRequest']): Promise<void> {
  return command('/auth/resend-activation', send('POST', body));
}

export function getMe(): Promise<User> {
  return request<User>('/users/me');
}

export function changePassword(body: Schema['ChangePasswordByUserRequest']): Promise<void> {
  return command('/users/me/password', send('PATCH', body));
}

export function requestEmailChange(body: Schema['ChangeEmailRequest']): Promise<void> {
  return command('/users/me/email', send('PATCH', body));
}

export function confirmEmailChange(body: Schema['ConfirmEmailChangeRequest']): Promise<void> {
  return command('/users/me/email/confirm', send('POST', body));
}

export function listWishlists(
  { archived = false, limit = 20, offset = 0 }: WishlistPageQuery & { archived?: boolean } = {},
  init?: RequestInit,
): Promise<Wishlist[]> {
  return request<Wishlist[]>(`/wishlists/${archived ? 'archived' : ''}${queryString({ limit, offset })}`, init);
}

export function getWishlist(wishlistUuid: string, init?: RequestInit): Promise<Wishlist> {
  return request<Wishlist>(`/wishlists/${encodeURIComponent(wishlistUuid)}`, init);
}

export function getUserWishlists(
  username: string,
  { limit = 20, offset = 0 }: WishlistPageQuery = {},
  init?: RequestInit,
): Promise<Wishlist[]> {
  return request<Wishlist[]>(
    `/wishlists/user/${encodeURIComponent(username)}${queryString({ limit, offset })}`,
    init,
  );
}

export function createWishlist(body: Schema['CreateWishlistRequest']): Promise<void> {
  return command('/wishlists/create', send('POST', body));
}

export function changeWishlistName(wishlistUuid: string, body: Schema['ChangeWishlistNameRequest']): Promise<void> {
  return command(`/wishlists/change-name/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function archiveWishlist(wishlistUuid: string): Promise<void> {
  return command(`/wishlists/archive/${encodeURIComponent(wishlistUuid)}`, { method: 'POST' });
}

export function unarchiveWishlist(wishlistUuid: string): Promise<void> {
  return command(`/wishlists/unarchive/${encodeURIComponent(wishlistUuid)}`, { method: 'POST' });
}

export function setWishlistVisibility(
  wishlistUuid: string,
  body: Schema['ChangeWishlistVisibilityRequest'],
): Promise<void> {
  return command(`/wishlists/set-visibility/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function addWishlistItem(wishlistUuid: string, body: Schema['AddWishlistItemRequest']): Promise<void> {
  return command(`/wishlists/add-item/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function removeWishlistItem(wishlistUuid: string, body: Schema['RemoveWishlistItemRequest']): Promise<void> {
  return command(`/wishlists/remove-item/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function markWishlistItemAsPurchased(
  wishlistUuid: string,
  body: Schema['SetWishlistItemStatusRequest'],
): Promise<void> {
  return command(`/wishlists/mark-item-as-purchased/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function markWishlistItemAsNotPurchased(
  wishlistUuid: string,
  body: Schema['SetWishlistItemStatusRequest'],
): Promise<void> {
  return command(`/wishlists/mark-item-as-not-purchased/${encodeURIComponent(wishlistUuid)}`, send('POST', body));
}

export function listUsers({ limit = 20, offset = 0 }: AdminPageQuery = {}, init?: RequestInit): Promise<AdminUser[]> {
  return request<AdminUser[]>(`/admin/users${queryString({ limit, offset })}`, init);
}

export function activateUser(username: string): Promise<void> {
  return command(`/admin/users/${encodeURIComponent(username)}/activate`, { method: 'PATCH' });
}

export function deactivateUser(username: string): Promise<void> {
  return command(`/admin/users/${encodeURIComponent(username)}/deactivate`, { method: 'PATCH' });
}

export function changeUserEmail(username: string, body: Schema['ChangeEmailRequest']): Promise<void> {
  return command(`/admin/users/${encodeURIComponent(username)}/email`, send('PATCH', body));
}

export function changeUserPassword(username: string, body: Schema['ChangePasswordWithoutOldPasswordRequest']): Promise<void> {
  return command(`/admin/users/${encodeURIComponent(username)}/password`, send('PATCH', body));
}

import { rememberSession, setAccessToken } from '../api/client';
import { getMe } from '../api/endpoints';
import type { Session } from './session-context';

export async function startSession(accessToken: string): Promise<Session> {
  setAccessToken(accessToken);
  rememberSession();
  const user = await getMe();
  return { user, accessToken };
}

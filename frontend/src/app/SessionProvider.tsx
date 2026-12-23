import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  forgetSession,
  refreshSession,
  request,
  setAccessToken,
  setUnauthorizedHandler,
  type User,
} from '../api/client';
import { SessionContext, type Session, type SessionContextValue } from './session-context';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const setSession = useCallback((next: Session | null) => {
    setSessionState(next);
    setAccessToken(next?.accessToken ?? null);
    if (!next) forgetSession();
  }, []);
  const refreshUser = useCallback(async () => {
    if (!session) return;
    const user = await request<User>('/users/me');
    setSessionState((current) => (current ? { ...current, user } : current));
  }, [session]);

  useEffect(() => {
    let active = true;
    setUnauthorizedHandler(() => setSession(null));
    const resume = async () => {
      try {
        const outcome = await refreshSession();
        if (!active || outcome.status !== 'refreshed') return;
        const user = await request<User>('/users/me');
        if (active) setSessionState({ user, accessToken: outcome.tokens.access_token });
      } catch {
        /* keep the session cookie so a transient failure can retry */
      } finally {
        if (active) setLoading(false);
      }
    };
    void resume();
    return () => {
      active = false;
    };
  }, [setSession]);

  const value = useMemo<SessionContextValue>(
    () => ({ session, loading, setSession, refreshUser }),
    [session, loading, setSession, refreshUser],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

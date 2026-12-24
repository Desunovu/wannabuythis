import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { forgetSession, refreshSession, setAccessToken, setUnauthorizedHandler } from '../api/client';
import { getMe } from '../api/endpoints';
import { SessionContext, type Session, type SessionContextValue } from './session-context';

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [session, setSessionState] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const setSession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSessionState(next);
    setAccessToken(next?.accessToken ?? null);
    if (!next) forgetSession();
  }, []);
  const refreshUser = useCallback(async () => {
    if (!session) return;
    const user = await getMe();
    if (sessionRef.current !== session) return;
    const next = { ...session, user };
    sessionRef.current = next;
    setSessionState(next);
  }, [session]);
  const endSession = useCallback(() => {
    if (!sessionRef.current) return;
    setSession(null);
    navigate('/auth', { replace: true, state: { notice: 'sessionExpired' } });
  }, [navigate, setSession]);

  useEffect(() => {
    setUnauthorizedHandler(endSession);
  }, [endSession]);

  useEffect(() => {
    let active = true;
    const resume = async () => {
      try {
        const outcome = await refreshSession();
        if (!active || outcome.status !== 'refreshed') return;
        const user = await getMe();
        if (active) setSession({ user, accessToken: outcome.tokens.access_token });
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

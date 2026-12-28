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
  const [startupError, setStartupError] = useState(false);
  const [startupAttempt, setStartupAttempt] = useState(0);
  const setSession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSessionState(next);
    setStartupError(false);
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
        if (!active) return;
        if (outcome.status === 'error') {
          setStartupError(true);
          return;
        }
        if (outcome.status !== 'refreshed') {
          setStartupError(false);
          return;
        }
        const user = await getMe();
        if (active) {
          setStartupError(false);
          setSession({ user, accessToken: outcome.tokens.access_token });
        }
      } catch {
        /* keep the session cookie so a transient failure can retry */
        if (active) setStartupError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void resume();
    return () => {
      active = false;
    };
  }, [setSession, startupAttempt]);

  const retryStartup = useCallback(() => {
    setStartupError(false);
    setLoading(true);
    setStartupAttempt((value) => value + 1);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({ session, loading, startupError, retryStartup, setSession, refreshUser }),
    [session, loading, startupError, retryStartup, setSession, refreshUser],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

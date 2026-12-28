import { createContext } from 'react';
import type { User } from '../api/endpoints';

export type Session = { user: User; accessToken: string };
export type SessionContextValue = {
  session: Session | null;
  loading: boolean;
  startupError: boolean;
  retryStartup: () => void;
  setSession: (value: Session | null) => void;
  refreshUser: () => Promise<void>;
};
export const SessionContext = createContext<SessionContextValue | null>(null);

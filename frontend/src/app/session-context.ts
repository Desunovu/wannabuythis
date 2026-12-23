import { createContext } from 'react';
import type { User } from '../api/client';

export type Session = { user: User; accessToken: string };
export type SessionContextValue = {
  session: Session | null;
  loading: boolean;
  setSession: (value: Session | null) => void;
  refreshUser: () => Promise<void>;
};
export const SessionContext = createContext<SessionContextValue | null>(null);

import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ErrorState, Loading, Notice } from '../components/ui';
import { usePreferences } from '../usePreferences';
import { useSession } from './useSession';

export function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, loading, startupError, retryStartup } = useSession();
  const { t } = usePreferences();
  if (loading) return <Loading />;
  if (!session && startupError) return <ErrorState message={t.startupError} onRetry={retryStartup} />;
  if (!session) return <Navigate to="/auth" replace />;
  if (admin && !session.user.is_superuser) return <Notice>{t.noAccess}</Notice>;
  return children;
}

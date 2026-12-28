import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorState, Loading } from '../components/ui';
import { usePreferences } from '../usePreferences';
import { NotFound } from '../pages/NotFound';
import { Landing } from '../pages/Landing';
import { ActivationPage } from '../pages/auth/ActivationPage';
import { AuthPage } from '../pages/auth/AuthPage';
import { AdminPage } from '../pages/admin/AdminPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { Dashboard } from '../pages/wishlists/Dashboard';
import { ExplorePage } from '../pages/wishlists/ExplorePage';
import { PublicWishlists } from '../pages/wishlists/PublicWishlists';
import { WishlistPage } from '../pages/wishlists/WishlistPage';
import { Protected } from './Protected';
import { useSession } from './useSession';

export function AppRoutes() {
  const { session, loading, startupError, retryStartup } = useSession();
  const { t } = usePreferences();

  return (
    <Routes>
      <Route
        path="/"
        element={
          loading ? (
            <Loading />
          ) : session ? (
            <Dashboard />
          ) : startupError ? (
            <ErrorState message={t.startupError} onRetry={retryStartup} />
          ) : (
            <Landing />
          )
        }
      />
      <Route path="/auth" element={loading ? <Loading /> : session ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route path="/activate" element={<ActivationPage />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/explore/:username" element={<PublicWishlists />} />
      <Route path="/users/:username" element={<PublicWishlists />} />
      <Route path="/wishlists/:uuid" element={<WishlistPage />} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
      <Route path="/admin" element={<Protected admin><AdminPage /></Protected>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

import { AppRoutes } from './app/AppRoutes';
import { SessionProvider } from './app/SessionProvider';
import { Shell } from './app/Shell';

export function App() {
  return (
    <SessionProvider>
      <Shell>
        <AppRoutes />
      </Shell>
    </SessionProvider>
  );
}

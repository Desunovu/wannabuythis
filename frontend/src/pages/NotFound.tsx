import { Link } from 'react-router-dom';
import { usePreferences } from '../usePreferences';

export function NotFound() {
  const { t } = usePreferences();
  return (
    <div className="empty-state">
      <span className="empty-icon">404</span>
      <h1>{t.notFound}</h1>
      <Link className="button secondary" to="/">
        {t.back}
      </Link>
    </div>
  );
}

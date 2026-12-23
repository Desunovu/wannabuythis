import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field } from '../../components/ui';
import { usePreferences } from '../../usePreferences';

export function ExplorePage() {
  const { t } = usePreferences();
  const [username, setUsername] = useState('');
  const navigate = useNavigate();
  return (
    <section className="narrow-page">
      <Link className="back-link" to="/">
        ← {t.back}
      </Link>
      <section className="form-card">
        <p className="eyebrow">{t.shared}</p>
        <h1>{t.explore}</h1>
        <form
          className="form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`/explore/${encodeURIComponent(username)}`);
          }}
        >
          <Field label={t.searchUser} value={username} onChange={(e) => setUsername(e.target.value)} required />
          <button className="button primary">{t.search} →</button>
        </form>
      </section>
    </section>
  );
}

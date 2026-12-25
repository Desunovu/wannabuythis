import { Link } from 'react-router-dom';
import { usePreferences } from '../usePreferences';

export function Landing() {
  const { t } = usePreferences();
  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">{t.motto}</span>
        <h1>{t.tagline}</h1>
        <p>{t.bodyCopy}</p>
        <div className="hero-actions">
          <Link className="button primary" to="/auth?mode=register">
            {t.register}
            <span>↗</span>
          </Link>
          <Link className="button secondary" to="/auth">
            {t.login}
          </Link>
        </div>
        <Link className="subtle-link" to="/explore">
          {t.explore} <span>→</span>
        </Link>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />
        <div className="art-note note-one">
          <span>✿</span>
          <strong>{t.noteOneTitle}</strong>
          <small>{t.noteOneSubtitle}</small>
        </div>
        <div className="art-note note-two">
          <span>♡</span>
          <strong>{t.noteTwoTitle}</strong>
          <small>{t.noteTwoSubtitle}</small>
        </div>
        <div className="art-center">✦</div>
        <div className="art-spark spark-one">✳</div>
        <div className="art-spark spark-two">✧</div>
      </div>
    </section>
  );
}

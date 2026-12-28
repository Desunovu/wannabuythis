import type { ChangeEvent, ReactNode } from 'react';
import { usePreferences } from '../usePreferences';

export function Loading() {
  const { t } = usePreferences();
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{t.loading}</span>
    </div>
  );
}

export function Notice({ children, kind = 'error' }: { children: ReactNode; kind?: 'error' | 'success' }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live={kind === 'error' ? 'assertive' : 'polite'}
      className={`notice ${kind}`}
    >
      {children}
    </div>
  );
}

export function PageTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = usePreferences();
  return (
    <div className="error-state">
      <Notice>{message}</Notice>
      <button className="button secondary" onClick={onRetry}>
        {t.retry}
      </button>
    </div>
  );
}

export function EmptyState({
  title,
  actionLabel,
  onCreate,
}: {
  title: string;
  actionLabel?: string;
  onCreate?: () => void;
}) {
  const { t } = usePreferences();
  return (
    <div className="empty-state">
      <span className="empty-icon">✧</span>
      <h2>{title}</h2>
      {onCreate && (
        <button className="button secondary" onClick={onCreate}>
          {actionLabel ?? t.createWishlist}
        </button>
      )}
    </div>
  );
}

export function Field(props: {
  label: string;
  name?: string;
  type?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  autoComplete?: string;
  pattern?: string;
  maxLength?: number;
  min?: string;
  max?: string;
  inputMode?: 'numeric' | 'text';
}) {
  const { label, ...input } = props;
  return (
    <label className="field">
      <span>{label}</span>
      <input aria-label={label} {...input} />
    </label>
  );
}

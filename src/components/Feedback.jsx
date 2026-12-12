import Icon from './Icons.jsx';

// Shared feedback components: loading, skeleton, empty, error, toast.

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="feedback feedback--loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** Shimmering placeholder blocks. variant: "stats" | "rows" | "block" */
export function Skeleton({ variant = 'block', count = 4, label = 'Loading…' }) {
  let content;
  if (variant === 'stats') {
    content = (
      <div className="stat-grid">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card skeleton-card">
            <div className="skeleton skeleton--line" style={{ width: '45%' }} />
            <div className="skeleton skeleton--big" style={{ width: '70%' }} />
          </div>
        ))}
      </div>
    );
  } else if (variant === 'rows') {
    content = (
      <div className="skeleton-rows">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="skeleton skeleton--row" />
        ))}
      </div>
    );
  } else {
    content = (
      <div className="card">
        <div className="skeleton skeleton--block" />
      </div>
    );
  }
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {content}
    </div>
  );
}

export function EmptyState({ title, message, action, icon = 'inbox' }) {
  return (
    <div className="feedback feedback--empty">
      <span className="empty__icon">
        <Icon name={icon} size={26} />
      </span>
      <p className="feedback__title">{title}</p>
      {message && <p className="muted">{message}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message || 'Something went wrong.';
  return (
    <div className="banner banner--error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn--small" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.type}`} role="status" aria-live="polite">
      <span>{toast.message}</span>
      <button type="button" className="toast__close" onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
<<<<<<< HEAD
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/main
=======
}
>>>>>>> origin/main

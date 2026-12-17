import { BookIcon, ResetIcon } from './Icons';

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div className="state-card state-card--error" role="alert">
      <span className="state-card__icon">
        <ResetIcon width={24} height={24} />
      </span>
      <h2>{title}</h2>
      <p>{message ?? 'Проверьте соединение и попробуйте ещё раз — Open Library иногда отвечает медленно.'}</p>
      <button type="button" className="btn btn--primary" onClick={onRetry}>
        Повторить
      </button>
    </div>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="state-card">
      <span className="state-card__icon">
        <BookIcon width={27} height={27} />
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {actionLabel && onAction ? (
        <button type="button" className="btn btn--primary" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function BookGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="book-grid" role="status" aria-label="Загрузка книг" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="book-card book-card--skeleton" aria-hidden="true">
          <div className="book-card__cover">
            <div className="skeleton skeleton-book-cover" />
          </div>
          <div className="book-card__body">
            <div className="skeleton skeleton-book-title" />
            <div className="skeleton skeleton-book-authors" />
            <div className="skeleton skeleton-book-year" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="detail-skeleton" role="status" aria-label="Загрузка книги" aria-busy="true">
      <div className="breadcrumbs" aria-hidden="true">
        <div className="skeleton skeleton-breadcrumb" />
      </div>
      <div className="book-detail" aria-hidden="true">
        <div className="book-detail__cover-column">
          <div className="book-detail__cover">
            <div className="skeleton skeleton-detail-cover" />
          </div>
        </div>
        <div className="book-detail__main">
          <div className="skeleton skeleton-detail-eyebrow" />
          <div className="book-detail__title-row">
            <div className="skeleton skeleton-detail-title" />
          </div>
          <div className="skeleton skeleton-detail-authors" />
          <div className="book-detail__meta">
            <div className="skeleton skeleton-detail-chip" style={{ width: 68 }} />
            <div className="skeleton skeleton-detail-chip" style={{ width: 96 }} />
            <div className="skeleton skeleton-detail-chip" style={{ width: 78 }} />
          </div>
          <div className="book-detail__section">
            <div className="section-heading">
              <div className="skeleton skeleton-detail-heading" />
            </div>
            <div className="skeleton skeleton-detail-line" style={{ width: '96%' }} />
            <div className="skeleton skeleton-detail-line" style={{ width: '90%' }} />
            <div className="skeleton skeleton-detail-line" style={{ width: '62%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

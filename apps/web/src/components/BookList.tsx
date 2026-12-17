import type { BookSummary } from '@wger/core';
import { BookCard } from './BookCard';

interface BookGridProps {
  books: BookSummary[];
  favoriteIds: ReadonlySet<string>;
  onToggleFavorite: (book: BookSummary) => void | Promise<void>;
}

export function BookGrid({ books, favoriteIds, onToggleFavorite }: BookGridProps) {
  return (
    <div className="book-grid content-enter">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          favorite={favoriteIds.has(book.id)}
          onToggleFavorite={(item) => void onToggleFavorite(item)}
        />
      ))}
    </div>
  );
}

export function LoadMore({
  hasMore,
  loadingMore,
  onPress,
  endText,
}: {
  hasMore: boolean;
  loadingMore: boolean;
  onPress: () => void;
  endText?: string;
}) {
  if (hasMore) {
    return (
      <div className="load-more">
        <button
          type="button"
          className="btn btn--primary"
          onClick={onPress}
          disabled={loadingMore}
        >
          {loadingMore ? 'Загружаем…' : 'Показать ещё'}
        </button>
      </div>
    );
  }

  return endText ? <p className="list-end">{endText}</p> : null;
}

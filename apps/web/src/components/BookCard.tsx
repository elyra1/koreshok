import { formatAuthors, formatYear, type BookSummary } from '@wger/core';
import { Link } from 'react-router-dom';
import { HeartButton } from './HeartButton';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: BookSummary;
  favorite: boolean;
  onToggleFavorite: (book: BookSummary) => void;
}

export function BookCard({ book, favorite, onToggleFavorite }: BookCardProps) {
  const authors = formatAuthors(book.authors);

  return (
    <article className="book-card">
      <div className="book-card__cover">
        <Link
          to={`/book/${book.id}`}
          className="book-card__cover-link"
          aria-hidden="true"
          tabIndex={-1}
        >
          <BookCover book={book} />
        </Link>
        <HeartButton
          active={favorite}
          onToggle={() => onToggleFavorite(book)}
          className="book-card__heart"
        />
      </div>
      <div className="book-card__body">
        <Link to={`/book/${book.id}`} className="book-card__title">
          {book.title}
        </Link>
        <p className="book-card__authors">{authors}</p>
        <p className="book-card__year">{formatYear(book.year)}</p>
      </div>
    </article>
  );
}

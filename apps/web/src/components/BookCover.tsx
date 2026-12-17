import { useEffect, useState } from 'react';
import {
  type BookSummary,
  coverDesignForBook,
  coverImageUrl,
  formatAuthors,
} from '@wger/core';

interface BookCoverProps {
  book: BookSummary;
  size?: 'card' | 'detail';
}

export function BookCover({ book, size = 'card' }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const coverUrl = book.coverId ? coverImageUrl(book.coverId, size === 'detail' ? 'L' : 'M') : null;

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [coverUrl]);

  if (coverUrl && !failed) {
    return (
      <div className={`book-cover book-cover--${size}`}>
        <img
          className={`book-cover__image ${loaded ? 'is-loaded' : ''}`}
          src={coverUrl}
          alt=""
          loading={size === 'detail' ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  const design = coverDesignForBook(book);
  const authors = formatAuthors(book.authors);

  return (
    <div
      className={`book-cover book-cover--${size} book-cover--generated book-cover--pattern-${design.pattern}`}
      style={{ backgroundColor: design.palette.background, color: design.palette.ink }}
      aria-hidden="true"
    >
      <span className="book-cover__brand">КОРЕШОК · OPEN LIBRARY</span>
      <span className="book-cover__shape" style={{ borderColor: design.palette.accent }} />
      <span className="book-cover__title">{book.title}</span>
      <span className="book-cover__rule" style={{ backgroundColor: design.palette.accent }} />
      <span className="book-cover__author">{authors}</span>
    </div>
  );
}

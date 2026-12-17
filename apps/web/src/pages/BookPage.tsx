import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  type BookGenre,
  OpenLibraryApiError,
  formatAuthors,
  genreById,
  isProbablyLong,
  languageLabel,
  useBookDetail,
  useFavorites,
} from '@wger/core';
import { BookCover } from '../components/BookCover';
import { HeartButton } from '../components/HeartButton';
import { ArrowLeftIcon } from '../components/Icons';
import { DetailSkeleton, EmptyState, ErrorState } from '../components/States';
import { webStorage } from '../storage';

export function BookPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const rawId = params.id ?? '';
  const workId = /^[A-Za-z0-9]+$/.test(rawId) ? rawId : null;
  const detailQuery = useBookDetail(workId);
  const { favoriteIds, toggleFavorite } = useFavorites(webStorage);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [workId]);

  if (detailQuery.isLoading) {
    return (
      <div className="container page">
        <DetailSkeleton />
      </div>
    );
  }

  const notFound =
    detailQuery.error instanceof OpenLibraryApiError && detailQuery.error.status === 404;

  if (detailQuery.isError && !notFound) {
    return (
      <div className="container page content-enter">
        <ErrorState
          title="Не удалось загрузить книгу"
          message={detailQuery.error.message}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const book = detailQuery.data;

  if (!book) {
    return (
      <div className="container page content-enter">
        <EmptyState
          title="Книга не найдена"
          message="Возможно, ссылка устарела. Вернитесь в каталог и выберите другую книгу."
          actionLabel="В каталог"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const genres = book.genreIds
    .map((id) => genreById(id))
    .filter((genre): genre is BookGenre => Boolean(genre));
  const descriptionIsLong = isProbablyLong(book.description);
  const authors = formatAuthors(book.authors);
  const isFavorite = favoriteIds.has(book.id);

  return (
    <div className="container page content-enter">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">
          <ArrowLeftIcon width={15} height={15} />
          Каталог
        </Link>
        <span className="breadcrumbs__sep">/</span>
        <span className="breadcrumbs__current">{book.title}</span>
      </nav>

      <div className="book-detail">
        <div className="book-detail__cover-column">
          <div className="book-detail__cover">
            <BookCover book={book} size="detail" />
          </div>
        </div>

        <div className="book-detail__main">
          <p className="eyebrow">Книга</p>

          <div className="book-detail__title-row">
            <div>
              <h1>{book.title}</h1>
              {book.subtitle ? <p className="book-detail__subtitle">{book.subtitle}</p> : null}
            </div>
            <HeartButton
              active={isFavorite}
              onToggle={() => void toggleFavorite(book)}
              size={22}
              className="heart-button--large"
            />
          </div>

          <p className="book-detail__authors">{authors}</p>

          <div className="book-detail__meta">
            {book.year ? <span className="book-meta-chip">{book.year}</span> : null}
            {book.languages.slice(0, 4).map((code) => (
              <span className="book-meta-chip" key={code}>
                {languageLabel(code)}
              </span>
            ))}
            {genres.map((genre) => (
              <Link
                key={genre.id}
                to={`/?genre=${encodeURIComponent(genre.id)}`}
                className="book-meta-chip book-meta-chip--genre"
              >
                {genre.label}
              </Link>
            ))}
          </div>

          <section className="book-detail__section" aria-labelledby="description-heading">
            <div className="section-heading">
              <h2 id="description-heading">Описание</h2>
            </div>
            {book.description ? (
              <>
                <p className={`description ${descriptionIsLong && !expanded ? 'is-clamped' : ''}`}>
                  {book.description}
                </p>
                {descriptionIsLong ? (
                  <button
                    type="button"
                    className="text-button description-toggle"
                    onClick={() => setExpanded((value) => !value)}
                  >
                    {expanded ? 'Свернуть' : 'Показать полностью'}
                  </button>
                ) : null}
              </>
            ) : (
              <p className="muted-text">Описание пока не добавлено.</p>
            )}
          </section>

          {book.subjects.length > 0 ? (
            <section className="book-detail__section" aria-labelledby="subjects-heading">
              <div className="section-heading">
                <h2 id="subjects-heading">Темы</h2>
              </div>
              <div className="chip-wrap">
                {book.subjects.slice(0, 14).map((subject) => (
                  <span key={subject} className="plain-chip">
                    {subject}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {book.publishers.length > 0 || book.isbns.length > 0 ? (
            <section className="book-detail__section" aria-labelledby="edition-heading">
              <div className="section-heading">
                <h2 id="edition-heading">Издание</h2>
              </div>
              {book.publishers.length > 0 ? (
                <p className="book-detail__edition-line">
                  <span>Издатель:</span> {book.publishers.slice(0, 3).join(', ')}
                </p>
              ) : null}
              {book.isbns.length > 0 ? (
                <p className="book-detail__edition-line">
                  <span>ISBN:</span> {book.isbns.slice(0, 3).join(' · ')}
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="book-detail__actions">
            <a
              className="btn btn--primary"
              href={book.openLibraryUrl}
              target="_blank"
              rel="noreferrer"
            >
              Открыть на Open Library
            </a>
          </div>

          <div className="attribution">
            <p>
              <strong>Данные:</strong>{' '}
              <a href="https://openlibrary.org" target="_blank" rel="noreferrer">
                Open Library
              </a>{' '}
              · проект Internet Archive.
            </p>
            <p>
              Обложки и описания могут иметь отдельные права; карточка использует
              библиографические данные Open Library.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

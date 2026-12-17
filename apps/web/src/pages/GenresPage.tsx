import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { genreById, useBookSearch, useFavorites } from '@wger/core';
import { BookGrid, LoadMore } from '../components/BookList';
import { GenreShelf } from '../components/GenreShelf';
import { BookGridSkeleton, EmptyState, ErrorState } from '../components/States';
import { genreParam } from '../lib/params';
import { webStorage } from '../storage';

export function GenresPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = genreParam(searchParams.get('genre'));
  const selectedGenre = genreById(selectedId);
  const resultsRef = useRef<HTMLElement>(null);
  const shouldScrollRef = useRef(false);

  const searchQuery = useBookSearch(
    { genreId: selectedGenre?.id ?? null },
    { enabled: Boolean(selectedGenre) },
  );
  const { favoriteIds, toggleFavorite } = useFavorites(webStorage);

  useEffect(() => {
    if (!selectedId || !shouldScrollRef.current) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    if (!searchQuery.isLoading) shouldScrollRef.current = false;
  }, [selectedId, searchQuery.isLoading]);

  const selectGenre = (id: string) => {
    const next = new URLSearchParams(searchParams);
    if (selectedId === id) {
      shouldScrollRef.current = false;
      next.delete('genre');
    } else {
      shouldScrollRef.current = true;
      next.set('genre', id);
    }
    setSearchParams(next, { replace: true });
  };

  const books = searchQuery.items;
  const loading = searchQuery.isLoading;

  return (
    <div className="container page">
      <header className="page-head">
        <h1>Стеллаж жанров</h1>
        <p className="page-head__lead">
          Жанры собраны как книги на полке. Выберите книгу, чтобы открыть подборку из
          Open Library.
        </p>
      </header>

      <GenreShelf selectedId={selectedId} onSelect={selectGenre} />

      <section className="genre-results" aria-live="polite" ref={resultsRef}>
        {selectedGenre ? (
          <>
            <div className="genre-results__head">
              <div>
                <p className="eyebrow">Жанр</p>
                <h2>{selectedGenre.label}</h2>
                <p className="genre-results__lead">{selectedGenre.blurb}</p>
              </div>
            </div>

            {loading ? (
              <BookGridSkeleton count={12} />
            ) : searchQuery.error ? (
              <div className="content-enter">
                <ErrorState
                  title="Не удалось загрузить жанр"
                  message={
                    searchQuery.error instanceof Error
                      ? searchQuery.error.message
                      : undefined
                  }
                  onRetry={() => void searchQuery.refetch()}
                />
              </div>
            ) : books.length === 0 ? (
              <div className="content-enter">
                <EmptyState
                  title="В этом жанре пока ничего не нашлось"
                  message="Попробуйте выбрать другую книгу на полке."
                />
              </div>
            ) : (
              <>
                <BookGrid
                  books={books}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={toggleFavorite}
                />
                <LoadMore
                  hasMore={searchQuery.hasNextPage}
                  loadingMore={searchQuery.isFetchingNextPage}
                  onPress={() => void searchQuery.fetchNextPage()}
                  endText="Вы дошли до конца списка"
                />
              </>
            )}
          </>
        ) : (
          <EmptyState
            title="Выберите книгу на полке"
            message="Книги на стеллаже — это жанры. Нажмите на любую, и мы загрузим подборку из Open Library."
          />
        )}
      </section>
    </div>
  );
}

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BOOK_GENRES,
  BOOK_SORT_OPTIONS,
  MAX_BOOK_YEAR,
  MIN_BOOK_YEAR,
  filterFavoriteBooks,
  normalizeYearRange,
  useBookSearch,
  useFavorites,
  useTrendingBooks,
} from '@wger/core';
import { BookGrid, LoadMore } from '../components/BookList';
import { BookGridSkeleton, EmptyState, ErrorState } from '../components/States';
import { ChevronDownIcon, ResetIcon, SearchIcon } from '../components/Icons';
import { genreParam, sortParam, sortParamValue, yearParam } from '../lib/params';
import { webStorage } from '../storage';

interface YearDraft {
  from: string;
  to: string;
}

type ParsedYear = number | null | 'invalid';

const SEARCH_DEBOUNCE_MS = 400;

function parseYearDraft(value: string): ParsedYear {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return yearParam(trimmed) ?? 'invalid';
}

function yearDraftFromRange(yearFrom: number | null, yearTo: number | null): YearDraft {
  return {
    from: yearFrom == null ? '' : String(yearFrom),
    to: yearTo == null ? '' : String(yearTo),
  };
}

function YearInput({
  label,
  name,
  value,
  invalid,
  onChange,
}: {
  label: string;
  name: keyof YearDraft;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <input
        className="year-input"
        type="number"
        name={name}
        min={MIN_BOOK_YEAR}
        max={MAX_BOOK_YEAR}
        step={1}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid ? true : undefined}
      />
    </label>
  );
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsRef = useRef(searchParams);
  useEffect(() => {
    searchParamsRef.current = searchParams;
  });
  const query = searchParams.get('q') ?? '';
  const genreId = genreParam(searchParams.get('genre'));
  const favoritesOnly = searchParams.get('fav') === '1';
  const sort = sortParam(searchParams.get('sort'));
  const { yearFrom, yearTo } = normalizeYearRange(
    yearParam(searchParams.get('from')),
    yearParam(searchParams.get('to')),
  );

  const [inputValue, setInputValue] = useState(query);
  const [yearDraft, setYearDraft] = useState<YearDraft>(() =>
    yearDraftFromRange(yearFrom, yearTo),
  );
  const [yearError, setYearError] = useState<string | null>(null);

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  const searchKey = searchParams.toString();
  useEffect(() => {
    setYearDraft(yearDraftFromRange(yearFrom, yearTo));
    setYearError(null);
  }, [searchKey, yearFrom, yearTo]);

  const effectiveGenreId = favoritesOnly ? null : genreId;
  const criteria = Boolean(
    query.trim() || effectiveGenreId || yearFrom != null || yearTo != null,
  );
  const favoriteFiltersActive = Boolean(query.trim() || yearFrom != null || yearTo != null);
  const mode: 'favorites' | 'search' | 'popular' = favoritesOnly
    ? 'favorites'
    : criteria
      ? 'search'
      : 'popular';

  const searchQuery = useBookSearch(
    {
      query,
      genreId: effectiveGenreId,
      yearFrom,
      yearTo,
      sort: !favoritesOnly && criteria ? sort : 'relevance',
    },
    { enabled: !favoritesOnly && criteria },
  );
  const trendingQuery = useTrendingBooks(!favoritesOnly && !criteria);
  const { favorites, favoriteIds, ready: favoritesReady, toggleFavorite } = useFavorites(webStorage);

  const visibleFavorites = filterFavoriteBooks(favorites, query, { yearFrom, yearTo });
  const books =
    mode === 'favorites'
      ? visibleFavorites
      : mode === 'search'
        ? searchQuery.items
        : trendingQuery.books;

  const loading =
    mode === 'favorites'
      ? !favoritesReady
      : mode === 'search'
        ? searchQuery.isLoading
        : trendingQuery.isLoading;

  const error =
    mode === 'favorites' ? null : mode === 'search' ? searchQuery.error : trendingQuery.error;

  const hasMore = mode === 'search' && Boolean(searchQuery.hasNextPage);
  const loadingMore = mode === 'search' && searchQuery.isFetchingNextPage;

  const hasActiveFilters = Boolean(
    query.trim() ||
      effectiveGenreId ||
      yearFrom != null ||
      yearTo != null ||
      (!favoritesOnly && sort !== 'relevance'),
  );
  const sortDisabled = !criteria || favoritesOnly;
  const sortTitle = sortDisabled
    ? favoritesOnly
      ? 'В избранном сортировка недоступна'
      : 'Сортировка доступна после поиска, выбора жанра или годов издания'
    : undefined;

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParamsRef.current);
    for (const [key, value] of Object.entries(patch)) {
      if (value == null || value === '') next.delete(key);
      else next.set(key, value);
    }

    const nextFavoritesOnly = next.get('fav') === '1';
    const nextCriteria = Boolean(
      (next.get('q') ?? '').trim() ||
        (!nextFavoritesOnly && genreParam(next.get('genre'))) ||
        yearParam(next.get('from')) != null ||
        yearParam(next.get('to')) != null,
    );
    if (!nextCriteria) next.delete('sort');

    setSearchParams(next, { replace: true });
  };

  const applyQuery = (value: string) => {
    const trimmed = value.trim();
    if (trimmed === query) return;
    updateParams({ q: trimmed || null });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyQuery(inputValue);
  };

  // updateParams читает актуальные searchParams через ref, поэтому эффект зависит только от поля и query.
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed === query) return;

    if (trimmed.length === 0) {
      updateParams({ q: null });
      return;
    }

    if (trimmed.length < 2) return;

    const timer = window.setTimeout(() => {
      updateParams({ q: trimmed });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [inputValue, query]);

  const applyYears = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const from = parseYearDraft(yearDraft.from);
    const to = parseYearDraft(yearDraft.to);
    if (from === 'invalid' || to === 'invalid') {
      setYearError(`Год должен быть целым числом от ${MIN_BOOK_YEAR} до ${MAX_BOOK_YEAR}`);
      return;
    }
    if (from != null && to != null && from > to) {
      setYearError('Год «от» не может быть больше года «до»');
      return;
    }

    const normalized = normalizeYearRange(from, to);
    setYearError(null);
    setYearDraft(yearDraftFromRange(normalized.yearFrom, normalized.yearTo));
    updateParams({
      from: normalized.yearFrom == null ? null : String(normalized.yearFrom),
      to: normalized.yearTo == null ? null : String(normalized.yearTo),
    });
  };

  const changeYearDraft = (field: keyof YearDraft, value: string) => {
    setYearDraft((draft) => ({ ...draft, [field]: value }));
    if (yearError) setYearError(null);
  };

  const clearFilters = (preserveFavorites: boolean) => {
    const next = new URLSearchParams();
    if (preserveFavorites && favoritesOnly) next.set('fav', '1');
    setSearchParams(next, { replace: true });
    setInputValue('');
    setYearDraft({ from: '', to: '' });
    setYearError(null);
  };

  const resetFilters = () => clearFilters(true);
  const goToCatalog = () => clearFilters(false);

  const retry = () => {
    if (mode === 'search') void searchQuery.refetch();
    if (mode === 'popular') void trendingQuery.refetch();
  };

  const emptyStateAction = favoritesOnly
    ? favoriteFiltersActive
      ? { label: 'Очистить фильтры', onAction: resetFilters }
      : { label: 'Перейти в каталог', onAction: goToCatalog }
    : mode === 'search'
      ? { label: 'Сбросить фильтры', onAction: resetFilters }
      : { label: 'Обновить', onAction: retry };

  const resultSummary = loading ? (
    'Загружаем книги…'
  ) : mode === 'favorites' ? (
    <>
      В избранном: <strong>{visibleFavorites.length}</strong>
    </>
  ) : mode === 'search' ? (
    <>
      Найдено: <strong>{searchQuery.total}</strong>
    </>
  ) : (
    'Популярное сейчас'
  );

  return (
    <div className="container page">
      <header className="page-head">
        <h1>Каталог книг</h1>
      </header>

      <div className="catalog-layout">
        <aside className="sidebar-card">
          <div className="sidebar-section">
            <label className="field sort-field" title={sortTitle}>
              <span className="field__label sort-field__label">Сортировка</span>
              <span className="select-shell">
                <select
                  value={sortDisabled ? 'relevance' : sort}
                  onChange={(event) =>
                    updateParams({ sort: sortParamValue(sortParam(event.target.value)) })
                  }
                  disabled={sortDisabled}
                >
                  {BOOK_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon width={16} height={16} />
              </span>
            </label>
          </div>

          <div className="sidebar-section">
            <h2 className="sidebar-title">Жанры</h2>
            <div className="genre-filter-list">
              {BOOK_GENRES.map((genre) => {
                const active = !favoritesOnly && genreId === genre.id;
                return (
                  <button
                    key={genre.id}
                    type="button"
                    className={`genre-filter ${active ? 'is-active' : ''}`}
                    onClick={() => updateParams({ genre: active ? null : genre.id })}
                    aria-pressed={active}
                    disabled={favoritesOnly}
                    title={favoritesOnly ? 'Жанры недоступны в избранном' : undefined}
                  >
                    <span
                      className="category-dot"
                      style={{ background: genre.palette.accent }}
                    />
                    <span>{genre.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sidebar-section sidebar-fields">
            <form className="year-filter" onSubmit={applyYears} noValidate>
              <h2 className="sidebar-title">Годы издания</h2>
              <div className="year-filter__row">
                <YearInput
                  label="от"
                  name="from"
                  value={yearDraft.from}
                  invalid={Boolean(yearError)}
                  onChange={(value) => changeYearDraft('from', value)}
                />
                <YearInput
                  label="до"
                  name="to"
                  value={yearDraft.to}
                  invalid={Boolean(yearError)}
                  onChange={(value) => changeYearDraft('to', value)}
                />
              </div>
              {yearError ? (
                <p className="year-filter__error" role="alert">
                  {yearError}
                </p>
              ) : null}
              <button type="submit" className="btn btn--primary year-filter__apply">
                Применить
              </button>
            </form>

            <button
              type="button"
              className="reset-button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
            >
              <ResetIcon width={16} height={16} />
              Сбросить фильтры
            </button>
          </div>
        </aside>

        <section className="catalog-content" aria-label="Результаты">
          <div className="toolbar">
            <form className="book-search" role="search" onSubmit={handleSubmit}>
              <label className="search-field">
                <SearchIcon width={19} height={19} />
                <span className="sr-only">Поиск книг</span>
                <input
                  type="search"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  placeholder="Название книги или автор"
                  autoComplete="off"
                  enterKeyHint="search"
                />
              </label>
            </form>
          </div>

          <div className="results-bar">
            <span>{resultSummary}</span>
            {hasActiveFilters ? (
              <button type="button" className="text-button" onClick={resetFilters}>
                Сбросить
              </button>
            ) : null}
          </div>

          {loading ? (
            <BookGridSkeleton />
          ) : error ? (
            <div className="content-enter">
              <ErrorState
                title="Не удалось загрузить книги"
                message={error instanceof Error ? error.message : undefined}
                onRetry={retry}
              />
            </div>
          ) : books.length === 0 ? (
            <div className="content-enter">
              <EmptyState
                title={
                  favoritesOnly
                    ? favoriteFiltersActive
                      ? 'Среди избранных ничего не нашлось'
                      : 'В избранном пока пусто'
                    : mode === 'search'
                      ? 'Книги не нашлись'
                      : 'Популярное сейчас недоступно'
                }
                message={
                  favoritesOnly
                    ? favoriteFiltersActive
                      ? 'Среди избранных книг нет совпадений. Очистите фильтры или добавьте книги с сердечком.'
                      : 'Нажимайте на сердечко у книги, чтобы собрать личную полку.'
                    : mode === 'search'
                      ? 'Попробуйте изменить запрос, выбрать другой жанр или убрать часть фильтров.'
                      : 'Попробуйте обновить витрину или начните с поиска.'
                }
                actionLabel={emptyStateAction.label}
                onAction={emptyStateAction.onAction}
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
                hasMore={hasMore}
                loadingMore={loadingMore}
                onPress={() => void searchQuery.fetchNextPage()}
                endText={
                  mode === 'search'
                    ? 'Вы дошли до конца списка'
                    : mode === 'favorites'
                      ? 'Избранное хранится на этом устройстве.'
                      : undefined
                }
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

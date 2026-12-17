import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import {
  BOOK_PAGE_SIZE,
  searchBooksPage,
  fetchBookDetail,
  fetchTrendingBooks,
  normalizeYearRange,
  type BookSearchRequest,
} from './books';
import {
  type KeyValueStorage,
  readFavorites,
  toFavorite,
  writeFavorites,
} from './storage';
import type {
  BookDetail,
  BookFavorite,
  BookSearchPage,
  BookSummary,
} from './types';

export const FAVORITES_QUERY_KEY = ['atlas', 'favorites'] as const;
export const TRENDING_QUERY_KEY = ['openlibrary', 'trending'] as const;
export const BOOK_SEARCH_QUERY_KEY = ['openlibrary', 'search'] as const;
export const bookQueryKey = (workId: string) => ['openlibrary', 'book', workId] as const;

const FIVE_MINUTES = 5 * 60 * 1000;
const THIRTY_MINUTES = 30 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

type BookSearchOptions = Omit<BookSearchRequest, 'page' | 'limit'>;

/**
 * Infinite query over search pages. `enabled` should only be true when there
 * is a search query, genre or year range; the empty state uses the trending feed.
 */
export function useBookSearch(
  params: BookSearchOptions,
  options: { enabled?: boolean } = {},
) {
  const query = params.query?.trim() ?? '';
  const genreId = params.genreId ?? '';
  const { yearFrom, yearTo } = normalizeYearRange(params.yearFrom, params.yearTo);
  const sort = params.sort ?? 'relevance';

  const hasCriteria = Boolean(query || genreId || yearFrom != null || yearTo != null);
  const enabled = hasCriteria && options.enabled !== false;

  const result = useInfiniteQuery<BookSearchPage>({
    queryKey: [...BOOK_SEARCH_QUERY_KEY, query, genreId, yearFrom, yearTo, sort],
    queryFn: ({ pageParam, signal }) =>
      searchBooksPage(
        {
          query,
          genreId: genreId || null,
          yearFrom,
          yearTo,
          sort,
          page: pageParam as number,
          limit: BOOK_PAGE_SIZE,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled,
    staleTime: FIVE_MINUTES,
    gcTime: THIRTY_MINUTES,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const items = useMemo(
    () => result.data?.pages.flatMap((page) => page.items) ?? [],
    [result.data],
  );
  const total = result.data?.pages[0]?.total ?? 0;

  return { ...result, items, total };
}

export function useTrendingBooks(enabled = true) {
  const result = useQuery<BookSummary[]>({
    queryKey: TRENDING_QUERY_KEY,
    queryFn: ({ signal }) => fetchTrendingBooks(signal),
    enabled,
    staleTime: THIRTY_MINUTES,
    gcTime: ONE_HOUR,
    refetchOnWindowFocus: false,
    retry: false,
  });

  return { ...result, books: result.data ?? [] };
}

export function useBookDetail(workId: string | null) {
  const enabled = Boolean(workId);

  return useQuery<BookDetail>({
    queryKey: workId ? bookQueryKey(workId) : ['openlibrary', 'book', 'invalid'],
    queryFn: ({ signal }) => {
      if (!workId) throw new Error('Не указан идентификатор книги');
      return fetchBookDetail(workId, signal);
    },
    enabled,
    staleTime: THIRTY_MINUTES,
    gcTime: ONE_HOUR,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useFavorites(storage: KeyValueStorage) {
  const queryClient = useQueryClient();
  const query = useQuery<BookFavorite[]>({
    queryKey: FAVORITES_QUERY_KEY,
    queryFn: () => readFavorites(storage),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const favorites = query.data ?? [];
  const favoriteIds = useMemo(
    () => new Set(favorites.map((book) => book.id)),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (book: BookSummary) => {
      let current = queryClient.getQueryData<BookFavorite[]>(FAVORITES_QUERY_KEY);
      if (!current) current = await readFavorites(storage);

      const exists = current.some((item) => item.id === book.id);
      const next = exists
        ? current.filter((item) => item.id !== book.id)
        : [...current, toFavorite(book)];

      queryClient.setQueryData<BookFavorite[]>(FAVORITES_QUERY_KEY, next);
      await writeFavorites(storage, next);
    },
    [queryClient, storage],
  );

  return {
    favorites,
    favoriteIds,
    ready: query.isSuccess || query.isError,
    toggleFavorite,
  };
}

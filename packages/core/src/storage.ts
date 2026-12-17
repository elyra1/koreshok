import type { BookFavorite, BookSummary } from './types';

/** Minimal storage abstraction: localStorage on web, AsyncStorage on mobile. */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null> | string | null;
  setItem(key: string, value: string): Promise<void> | void;
  removeItem?(key: string): Promise<void> | void;
}

export const FAVORITES_STORAGE_KEY = 'atlas.books.favorites.v1';

function isBookFavorite(value: unknown): value is BookFavorite {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<BookFavorite>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.title === 'string' &&
    candidate.title.length > 0 &&
    Array.isArray(candidate.authors) &&
    candidate.authors.every((author) => typeof author === 'string')
  );
}

export function toFavorite(book: BookSummary): BookFavorite {
  return {
    id: book.id,
    title: book.title,
    authors: [...book.authors],
    ...(book.coverId != null ? { coverId: book.coverId } : {}),
    ...(book.year != null ? { year: book.year } : {}),
  };
}

export async function readFavorites(storage: KeyValueStorage): Promise<BookFavorite[]> {
  try {
    const raw = await storage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBookFavorite).map((book) => toFavorite(book));
  } catch {
    return [];
  }
}

export async function writeFavorites(
  storage: KeyValueStorage,
  favorites: readonly BookFavorite[],
): Promise<void> {
  try {
    await storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    // Storage can be unavailable (private mode, quota); favorites stay in memory.
  }
}

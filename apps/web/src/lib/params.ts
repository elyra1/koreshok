import { genreById, MAX_BOOK_YEAR, MIN_BOOK_YEAR, type BookSort } from '@wger/core';

export function genreParam(value: string | null): string | null {
  return genreById(value)?.id ?? null;
}

export function yearParam(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) &&
    parsed >= MIN_BOOK_YEAR &&
    parsed <= MAX_BOOK_YEAR
    ? parsed
    : null;
}

export function sortParam(value: string | null): BookSort {
  return value === 'new' || value === 'old' ? value : 'relevance';
}

export function sortParamValue(sort: BookSort): string | null {
  return sort === 'relevance' ? null : sort;
}

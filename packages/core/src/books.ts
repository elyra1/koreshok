import { fetchOpenLibrarySearch, fetchOpenLibraryTrending, OpenLibraryApiError } from './api';
import { genreById, genreIdsForSubjects } from './genres';
import { htmlToText } from './html';
import type {
  BookDetail,
  BookFavorite,
  BookSearchPage,
  BookSort,
  BookSummary,
  OpenLibraryDescriptionObject,
  OpenLibrarySearchDoc,
} from './types';

export const BOOK_PAGE_SIZE = 20;
export const MIN_BOOK_YEAR = 1000;
export const MAX_BOOK_YEAR = new Date().getFullYear();
export const BOOK_SORT_OPTIONS: readonly { value: BookSort; label: string }[] = [
  { value: 'relevance', label: 'По релевантности' },
  { value: 'new', label: 'Сначала новые' },
  { value: 'old', label: 'Сначала старые' },
];

const LIST_FIELDS = 'key,title,author_name,cover_i,first_publish_year';
const DETAIL_FIELDS =
  'key,title,subtitle,author_name,cover_i,first_publish_year,language,publisher,isbn,subject,description';

export interface BookSearchRequest {
  query?: string;
  genreId?: string | null;
  yearFrom?: number | null;
  yearTo?: number | null;
  sort?: BookSort;
  page?: number;
  limit?: number;
}

function normalizeYear(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value < MIN_BOOK_YEAR || value > MAX_BOOK_YEAR) return null;
  return value;
}

export function normalizeYearRange(
  yearFrom?: number | null,
  yearTo?: number | null,
): { yearFrom: number | null; yearTo: number | null } {
  let from = normalizeYear(yearFrom);
  let to = normalizeYear(yearTo);
  if (from != null && to != null && from > to) {
    [from, to] = [to, from];
  }
  return { yearFrom: from, yearTo: to };
}

export function formatAuthors(authors: readonly string[]): string {
  return authors.length > 0 ? authors.join(', ') : 'Автор не указан';
}

export function formatYear(year: number | undefined): string {
  return year != null ? String(year) : 'Год не указан';
}

function uniqueStrings(values: readonly (string | null | undefined)[] | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values ?? []) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function workIdFromKey(key: string): string | null {
  if (!key.startsWith('/works/')) return null;
  const id = key.slice('/works/'.length).trim();
  return id || null;
}

function extractDescription(
  description: OpenLibrarySearchDoc['description'],
): string {
  if (!description) return '';
  if (typeof description === 'string') return htmlToText(description);
  if (Array.isArray(description)) {
    return description
      .map((item) => (typeof item.value === 'string' ? item.value : ''))
      .filter(Boolean)
      .join('\n\n');
  }
  if (typeof description === 'object') {
    return htmlToText((description as OpenLibraryDescriptionObject).value);
  }
  return '';
}

export function normalizeSearchDoc(doc: OpenLibrarySearchDoc): BookSummary | null {
  if (!doc.key) return null;
  const id = workIdFromKey(doc.key);
  const title = doc.title?.trim();
  if (!id || !title) return null;

  return {
    id,
    title,
    subtitle: doc.subtitle?.trim() || undefined,
    authors: uniqueStrings(doc.author_name),
    coverId:
      typeof doc.cover_i === 'number' && Number.isFinite(doc.cover_i) && doc.cover_i > 0
        ? doc.cover_i
        : undefined,
    year:
      typeof doc.first_publish_year === 'number' &&
      Number.isFinite(doc.first_publish_year)
        ? doc.first_publish_year
        : undefined,
  };
}

function buildSearchQuery(
  query: string | undefined,
  yearFrom: number | null,
  yearTo: number | null,
): string {
  const parts: string[] = [];
  const text = query?.trim().replace(/\s+/g, ' ') ?? '';
  if (text) parts.push(text);
  if (yearFrom != null || yearTo != null) {
    const from = yearFrom != null ? String(yearFrom) : '*';
    const to = yearTo != null ? String(yearTo) : '*';
    parts.push(`first_publish_year:[${from} TO ${to}]`);
  }
  return parts.join(' ');
}

function isSort(value: BookSort | undefined): value is 'new' | 'old' {
  return value === 'new' || value === 'old';
}

export async function searchBooksPage(
  request: BookSearchRequest,
  signal?: AbortSignal,
): Promise<BookSearchPage> {
  const page = Math.max(1, Math.floor(request.page ?? 1));
  const limit = Math.max(1, Math.floor(request.limit ?? BOOK_PAGE_SIZE));
  const genre = genreById(request.genreId);
  const { yearFrom, yearTo } = normalizeYearRange(request.yearFrom, request.yearTo);
  const query = buildSearchQuery(request.query, yearFrom, yearTo);

  if (!query && !genre) {
    throw new OpenLibraryApiError('Не заданы параметры поиска книг');
  }

  const response = await fetchOpenLibrarySearch(
    {
      q: query || undefined,
      subject: genre?.subject,
      sort: isSort(request.sort) ? request.sort : undefined,
      page,
      limit,
      fields: LIST_FIELDS,
    },
    signal,
  );

  const items = response.docs
    .map(normalizeSearchDoc)
    .filter((item): item is BookSummary => item !== null);
  const total =
    typeof response.numFound === 'number' && Number.isFinite(response.numFound)
      ? response.numFound
      : items.length;

  return {
    items,
    total,
    page,
    pageSize: limit,
    hasMore: page * limit < total,
  };
}

export async function fetchTrendingBooks(signal?: AbortSignal): Promise<BookSummary[]> {
  const response = await fetchOpenLibraryTrending(signal);
  const seen = new Set<string>();
  const books: BookSummary[] = [];
  for (const doc of response.works ?? []) {
    const book = normalizeSearchDoc(doc);
    if (!book || seen.has(book.id)) continue;
    seen.add(book.id);
    books.push(book);
  }
  return books;
}

export async function fetchBookDetail(
  workId: string,
  signal?: AbortSignal,
): Promise<BookDetail> {
  if (!/^[A-Za-z0-9]+$/.test(workId)) {
    throw new OpenLibraryApiError('Некорректный идентификатор книги', 400);
  }

  // Open Library has no single work payload with descriptions, subjects and
  // edition fields. One search request by work key keeps the detail screen
  // within the same 1 request/sec budget as the catalogue.
  const response = await fetchOpenLibrarySearch(
    {
      q: `key:"/works/${workId}"`,
      limit: 1,
      fields: DETAIL_FIELDS,
    },
    signal,
  );

  const doc = response.docs[0];
  const summary = doc ? normalizeSearchDoc(doc) : null;
  if (!doc || !summary) {
    throw new OpenLibraryApiError('Книга не найдена', 404);
  }

  const subjects = uniqueStrings(doc.subject);

  return {
    ...summary,
    description: extractDescription(doc.description),
    languages: uniqueStrings(doc.language),
    publishers: uniqueStrings(doc.publisher),
    isbns: uniqueStrings(doc.isbn),
    subjects,
    genreIds: genreIdsForSubjects(subjects),
    openLibraryUrl: `https://openlibrary.org/works/${summary.id}`,
  };
}

const collator =
  typeof Intl !== 'undefined' && typeof Intl.Collator === 'function'
    ? new Intl.Collator('ru', { sensitivity: 'base', numeric: true })
    : null;

function compareTitles(a: BookFavorite, b: BookFavorite): number {
  if (collator) return collator.compare(a.title, b.title);
  return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
}

export function filterFavoriteBooks(
  favorites: readonly BookFavorite[],
  query: string | null | undefined,
  range?: { yearFrom?: number | null; yearTo?: number | null },
): BookFavorite[] {
  const normalized = (query ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const tokens = normalized ? normalized.split(' ') : [];
  const { yearFrom, yearTo } = normalizeYearRange(range?.yearFrom, range?.yearTo);
  const hasYearRange = yearFrom != null || yearTo != null;

  return favorites
    .filter((book) => {
      if (hasYearRange) {
        if (typeof book.year !== 'number' || !Number.isFinite(book.year)) return false;
        if (yearFrom != null && book.year < yearFrom) return false;
        if (yearTo != null && book.year > yearTo) return false;
      }
      if (tokens.length === 0) return true;
      const haystack = [book.title, ...book.authors].join(' ').toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    })
    .sort(compareTitles);
}

const LANGUAGE_LABELS: Record<string, string> = {
  eng: 'Английский',
  rus: 'Русский',
  fre: 'Французский',
  fra: 'Французский',
  ger: 'Немецкий',
  deu: 'Немецкий',
  spa: 'Испанский',
  ita: 'Итальянский',
  por: 'Португальский',
  pol: 'Польский',
  ukr: 'Украинский',
  nld: 'Нидерландский',
  dut: 'Нидерландский',
  lat: 'Латинский',
  swe: 'Шведский',
  jpn: 'Японский',
  chi: 'Китайский',
  zho: 'Китайский',
  ara: 'Арабский',
  hin: 'Хинди',
  tur: 'Турецкий',
  cze: 'Чешский',
  ces: 'Чешский',
  gre: 'Греческий',
  ell: 'Греческий',
  heb: 'Иврит',
  dan: 'Датский',
  fin: 'Финский',
  nor: 'Норвежский',
  kor: 'Корейский',
  vie: 'Вьетнамский',
  hun: 'Венгерский',
  rum: 'Румынский',
  ron: 'Румынский',
  bul: 'Болгарский',
  srp: 'Сербский',
  hrv: 'Хорватский',
  slo: 'Словацкий',
  slk: 'Словацкий',
  slv: 'Словенский',
  lit: 'Литовский',
  lav: 'Латышский',
  est: 'Эстонский',
  fas: 'Персидский',
  per: 'Персидский',
};

export function languageLabel(code: string): string {
  return LANGUAGE_LABELS[code.toLowerCase()] ?? code.toUpperCase();
}

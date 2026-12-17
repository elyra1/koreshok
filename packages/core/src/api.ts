import type { OpenLibrarySearchResponse, OpenLibraryTrendingResponse } from './types';

export const OPEN_LIBRARY_BASE_URL = 'https://openlibrary.org';

/**
 * Open Library asks anonymous clients to stay at one request per second.
 * Searching by a key or a page is intentionally one request; nothing here
 * walks the catalogue.
 */
const MIN_REQUEST_INTERVAL_MS = 1_100;
const REQUEST_TIMEOUT_MS = 25_000;

export class OpenLibraryApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'OpenLibraryApiError';
    this.status = status;
  }
}

export type OpenLibraryParams = Record<string, string | number | undefined>;

function abortError(): Error {
  const error = new Error('Запрос отменён');
  error.name = 'AbortError';
  return error;
}

function buildUrl(path: string, params: OpenLibraryParams = {}): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `${OPEN_LIBRARY_BASE_URL}${path}${query ? `?${query}` : ''}`;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new OpenLibraryApiError(
        `Open Library вернула ошибку (код ${response.status})`,
        response.status,
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof OpenLibraryApiError) throw error;
    if (signal?.aborted) throw abortError();
    if (controller.signal.aborted) {
      throw new OpenLibraryApiError('Open Library не ответила вовремя');
    }
    if (typeof console !== 'undefined') {
      console.warn('Open Library request failed', error);
    }
    throw new OpenLibraryApiError(
      'Не удалось связаться с Open Library. Проверьте подключение к интернету.',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

let tail: Promise<void> = Promise.resolve();
let lastRequestStartedAt = 0;

function requestJson<T>(
  path: string,
  params?: OpenLibraryParams,
  signal?: AbortSignal,
): Promise<T> {
  const url = buildUrl(path, params);
  const result = tail.then(async () => {
    if (signal?.aborted) throw abortError();

    const waitMs = Math.max(
      0,
      lastRequestStartedAt + MIN_REQUEST_INTERVAL_MS - Date.now(),
    );
    if (waitMs > 0) await wait(waitMs, signal);
    if (signal?.aborted) throw abortError();

    lastRequestStartedAt = Date.now();
    return fetchJson<T>(url, signal);
  });

  // Keep the queue alive even when a caller aborts or the request fails.
  tail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function fetchOpenLibrarySearch(
  params: OpenLibraryParams,
  signal?: AbortSignal,
): Promise<OpenLibrarySearchResponse> {
  return requestJson<OpenLibrarySearchResponse>('/search.json', params, signal);
}

export function fetchOpenLibraryTrending(
  signal?: AbortSignal,
): Promise<OpenLibraryTrendingResponse> {
  return requestJson<OpenLibraryTrendingResponse>('/trending/now.json', undefined, signal);
}

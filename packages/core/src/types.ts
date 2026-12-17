/** Raw Open Library response shapes (only the fields this app uses). */

export interface OpenLibrarySearchDoc {
  key: string;
  title?: string;
  subtitle?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  language?: string[];
  publisher?: string[];
  isbn?: string[];
  subject?: string[];
  description?: string | OpenLibraryDescriptionObject | OpenLibraryDescriptionObject[];
}

export interface OpenLibraryDescriptionObject {
  value?: string;
}

export interface OpenLibrarySearchResponse {
  numFound: number;
  docs: OpenLibrarySearchDoc[];
}

export interface OpenLibraryTrendingResponse {
  works: OpenLibrarySearchDoc[];
}

export type BookSort = 'relevance' | 'new' | 'old';

export interface BookSummary {
  /** Work id without the leading "/works/", for example "OL82563W". */
  id: string;
  title: string;
  subtitle?: string;
  authors: string[];
  coverId?: number;
  year?: number;
}

export interface BookSearchPage {
  items: BookSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface BookDetail extends BookSummary {
  description: string;
  languages: string[];
  publishers: string[];
  isbns: string[];
  subjects: string[];
  genreIds: string[];
  openLibraryUrl: string;
}

/** The compact snapshot kept on-device so favorites work without a network call. */
export interface BookFavorite {
  id: string;
  title: string;
  authors: string[];
  coverId?: number;
  year?: number;
}

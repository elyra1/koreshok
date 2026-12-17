import type { BookSummary } from './types';

export interface CoverPalette {
  background: string;
  ink: string;
  accent: string;
}

export interface BookCoverDesign {
  palette: CoverPalette;
  pattern: number;
}

type CoverSize = 'S' | 'M' | 'L';

const COVER_PALETTES: CoverPalette[] = [
  { background: '#173F35', ink: '#FFFDF7', accent: '#D8F36A' },
  { background: '#E8DCC2', ink: '#1C2A1F', accent: '#E4654A' },
  { background: '#28334F', ink: '#F6EAD6', accent: '#E6B85C' },
  { background: '#74332C', ink: '#FFF1E3', accent: '#E8C48C' },
  { background: '#C5D2C0', ink: '#173F35', accent: '#173F35' },
  { background: '#1D1D1B', ink: '#F1E8D8', accent: '#E4654A' },
  { background: '#D2A35F', ink: '#26311F', accent: '#FFF6E5' },
  { background: '#F1E7D2', ink: '#5B2A22', accent: '#D8F36A' },
];

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function coverImageUrl(coverId: number, size: CoverSize = 'M'): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

export function coverDesignForBook(
  book: Pick<BookSummary, 'id' | 'title'>,
): BookCoverDesign {
  const seed = hashString(`${book.id}|${book.title}`);
  return {
    palette: COVER_PALETTES[seed % COVER_PALETTES.length],
    pattern: (seed >>> 8) % 3,
  };
}

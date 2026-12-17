import type { CoverPalette } from './cover';

export interface BookGenre {
  id: string;
  label: string;
  /** Open Library `subject` query value. */
  subject: string;
  blurb: string;
  aliases: readonly string[];
  palette: CoverPalette;
}

export const BOOK_GENRES: readonly BookGenre[] = [
  {
    id: 'fantasy',
    label: 'Фэнтези',
    subject: 'fantasy',
    blurb: 'Миры, магия и большие путешествия',
    aliases: ['fantasy'],
    palette: { background: '#173F35', ink: '#FFFDF7', accent: '#D8F36A' },
  },
  {
    id: 'science-fiction',
    label: 'Фантастика',
    subject: 'science fiction',
    blurb: 'Космос, будущее и другие невозможности',
    aliases: ['science fiction', 'science-fiction', 'sci-fi'],
    palette: { background: '#202A44', ink: '#F4E9D5', accent: '#77D8C8' },
  },
  {
    id: 'mystery',
    label: 'Детективы',
    subject: 'mystery',
    blurb: 'Тайны, улики и неожиданные развязки',
    aliases: ['mystery', 'detective stories', 'detective and mystery'],
    palette: { background: '#3D2C2A', ink: '#F6E8D8', accent: '#E4654A' },
  },
  {
    id: 'romance',
    label: 'Романтика',
    subject: 'romance',
    blurb: 'Встречи, чувства и счастливые случайности',
    aliases: ['romance', 'love stories'],
    palette: { background: '#9D4E47', ink: '#FFF0E5', accent: '#F5C7B8' },
  },
  {
    id: 'classics',
    label: 'Классика',
    subject: 'classics',
    blurb: 'Книги, которые пережили свои эпохи',
    aliases: ['classics', 'classical literature'],
    palette: { background: '#E7DBC5', ink: '#1E2A20', accent: '#173F35' },
  },
  {
    id: 'adventure',
    label: 'Приключения',
    subject: 'adventure',
    blurb: 'Дороги, риски и открытия за поворотом',
    aliases: ['adventure'],
    palette: { background: '#C7823D', ink: '#241A0E', accent: '#FFF1C9' },
  },
  {
    id: 'horror',
    label: 'Ужасы',
    subject: 'horror',
    blurb: 'Тёмные комнаты и то, что живёт за дверью',
    aliases: ['horror'],
    palette: { background: '#171716', ink: '#F0E7DA', accent: '#E4654A' },
  },
  {
    id: 'biography',
    label: 'Биографии',
    subject: 'biography',
    blurb: 'Настоящие жизни и истории за ними',
    aliases: ['biography', 'biographies', 'autobiography', 'memoir'],
    palette: { background: '#2F5966', ink: '#FFF7E8', accent: '#D8F36A' },
  },
];

export function genreById(id: string | null | undefined): BookGenre | undefined {
  if (!id) return undefined;
  return BOOK_GENRES.find((genre) => genre.id === id);
}

/**
 * Maps fuzzy Open Library subjects to the small, curated shelf. The shelf is
 * deliberately narrower than the API: eight genres, all with Russian labels.
 */
export function genreIdsForSubjects(subjects: readonly string[]): string[] {
  const lowered = subjects.map((subject) => subject.toLowerCase());
  return BOOK_GENRES.filter((genre) =>
    genre.aliases.some((alias) => lowered.some((subject) => subject.includes(alias))),
  ).map((genre) => genre.id);
}

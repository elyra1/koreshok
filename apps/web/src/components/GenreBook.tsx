import type { BookGenre } from '@wger/core';

interface GenreBookProps {
  genre: BookGenre;
  selected: boolean;
  onSelect: (genreId: string) => void;
}

export function GenreBook({ genre, selected, onSelect }: GenreBookProps) {
  return (
    <button
      type="button"
      className={`genre-book ${selected ? 'is-selected' : ''}`}
      style={{ backgroundColor: genre.palette.background, color: genre.palette.ink }}
      onClick={() => onSelect(genre.id)}
      aria-pressed={selected}
      aria-label={`Жанр: ${genre.label}`}
    >
      <span className="genre-book__eyebrow">Жанр</span>
      <span className="genre-book__title">{genre.label}</span>
      <span className="genre-book__rule" style={{ backgroundColor: genre.palette.accent }} />
      <span className="genre-book__blurb">{genre.blurb}</span>
    </button>
  );
}

import { BOOK_GENRES } from '@wger/core';
import { GenreBook } from './GenreBook';

interface GenreShelfProps {
  selectedId: string | null;
  onSelect: (genreId: string) => void;
}

const SHELVES = [BOOK_GENRES.slice(0, 4), BOOK_GENRES.slice(4, 8)];

export function GenreShelf({ selectedId, onSelect }: GenreShelfProps) {
  return (
    <div className="genre-shelf" aria-label="Полка жанров">
      {SHELVES.map((shelf) => (
        <div className="genre-shelf__row" key={shelf[0]?.id}>
          <div className="genre-shelf__books">
            {shelf.map((genre) => (
              <GenreBook
                key={genre.id}
                genre={genre}
                selected={selectedId === genre.id}
                onSelect={onSelect}
              />
            ))}
          </div>
          <div className="genre-shelf__plank" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

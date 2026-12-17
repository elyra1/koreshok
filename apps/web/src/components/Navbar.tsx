import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { useFavorites } from '@wger/core';
import { webStorage } from '../storage';
import { HeartIcon } from './Icons';

const FAVORITES_PRESERVED_PARAMS = ['q', 'from', 'to', 'sort'] as const;

export function Navbar() {
  const { favorites } = useFavorites(webStorage);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isCatalog = location.pathname === '/';
  const favoritesActive = isCatalog && searchParams.get('fav') === '1';

  let favoritesTo = '/?fav=1';
  if (isCatalog) {
    const next = new URLSearchParams();
    for (const key of FAVORITES_PRESERVED_PARAMS) {
      const value = searchParams.get(key);
      if (value) next.set(key, value);
    }
    if (!favoritesActive) next.set('fav', '1');
    favoritesTo = next.toString() ? `/?${next.toString()}` : '/';
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="brand" aria-label="Корешок — на главную">
          <span className="brand__mark">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={38}
              height={38}
            />
          </span>
          <span className="brand__text">
            <span className="brand__name">КОРЕШОК</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Основная навигация">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
            Каталог
          </NavLink>
          <NavLink
            to="/genres"
            className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
          >
            Жанры
          </NavLink>
        </nav>

        <Link
          to={favoritesTo}
          className={`favorites-pill${favoritesActive ? ' is-active' : ''}`}
          aria-label={`Избранное: ${favorites.length}`}
        >
          <HeartIcon filled={favorites.length > 0} width={16} height={16} />
          <span>Избранное</span>
          <span className="favorites-pill__badge">{favorites.length}</span>
        </Link>
      </div>
    </header>
  );
}

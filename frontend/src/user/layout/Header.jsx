import { Link } from 'react-router-dom';
import { Logo } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { CityMenu } from './CityMenu.jsx';
import { SearchField } from './SearchField.jsx';

/** Production sticky header with unified search+city bar, responsive mobile rows, and AccountMenu. */
export function Header({ searchQuery, onSearchChange, city, cities, onCityChange, showFilters = true }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto hidden h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 md:flex">
        <Link to="/" className="no-underline shrink-0" aria-label="EventHub Home">
          <Logo size={32} />
        </Link>
        {showFilters && (
          <div className="flex flex-1 max-w-[560px] items-center rounded-10 border border-solid border-field bg-surface">
            <SearchField value={searchQuery} onChange={onSearchChange} />
            {cities.length > 0 && <div className="h-6 w-px bg-line" aria-hidden="true" />}
            <CityMenu city={city} cities={cities} onChange={onCityChange} />
          </div>
        )}
        <AccountMenu />
      </div>
      <div className="md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link to="/" className="no-underline shrink-0" aria-label="EventHub Home">
            <Logo size={32} />
          </Link>
          <AccountMenu />
        </div>
        {showFilters && (
          <div className="px-4 pb-3">
            <div className="flex items-center rounded-10 border border-solid border-field bg-surface">
              <SearchField value={searchQuery} onChange={onSearchChange} />
              <CityMenu city={city} cities={cities} onChange={onCityChange} compact />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

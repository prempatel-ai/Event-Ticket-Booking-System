import { Link } from 'react-router-dom';
import { Input, Logo } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { CityMenu } from './CityMenu.jsx';

/** Sticky public header with brand mark, search input, city filter, and account menu. */
export function Header({ searchQuery, onSearchChange, city, cities, onCityChange, showFilters = true }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="no-underline shrink-0" aria-label="EventHub Home">
          <Logo size={32} />
        </Link>
        {showFilters && (
          <div className="flex flex-1 items-center gap-2 max-w-xl">
            <Input
              aria-label="Search events"
              placeholder="Search events, venues, or cities"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full"
            />
            <div className="hidden sm:block">
              <CityMenu city={city} cities={cities} onChange={onCityChange} />
            </div>
          </div>
        )}
        <AccountMenu />
      </div>
    </header>
  );
}

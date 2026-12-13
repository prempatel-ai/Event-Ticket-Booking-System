import { Link } from 'react-router-dom';
import { BrandLogo } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { CategoryTabs } from './CategoryTabs.jsx';
import { CityMenu } from './CityMenu.jsx';
import { SearchField } from './SearchField.jsx';
import { SearchPill } from './SearchPill.jsx';
import { UserNotifications } from './UserNotifications.jsx';

function MobileHeaderRow({ showFilters, searchQuery, onSearchChange, city, cities, onCityChange }) {
  return (
    <div className="md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/" className="no-underline" aria-label="EventHub Home">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <UserNotifications />
          <AccountMenu />
        </div>
      </div>
      {showFilters && (
        <div className="px-4 pb-3">
          <div className="flex items-center rounded-full border border-solid border-line-strong bg-surface shadow-hairline pl-2 pr-1">
            <SearchField value={searchQuery} onChange={onSearchChange} />
            <CityMenu city={city} cities={cities} onChange={onCityChange} compact />
          </div>
        </div>
      )}
    </div>
  );
}

/** AirHome-inspired public header with wordmark, floating 3-segment search pill, and icon tabs. */
export function Header({
  searchQuery,
  onSearchChange,
  city,
  cities,
  onCityChange,
  datePreset = 'any',
  onDateChange,
  category = 'all',
  onCategoryChange,
  showFilters = true,
}) {
  return (
    <header className="sticky top-0 z-20 border-0 border-b border-solid border-line bg-surface">
      <div className="box-border mx-auto hidden max-w-[1280px] items-center justify-between gap-6 px-10 h-20 md:flex">
        <Link to="/" className="no-underline" aria-label="EventHub Home">
          <BrandLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <UserNotifications />
          <AccountMenu />
        </div>
      </div>
      {showFilters && (
        <div className="hidden md:block px-6 pb-5 pt-1">
          <SearchPill city={city} cities={cities} onCityChange={onCityChange} datePreset={datePreset} onDateChange={onDateChange} searchQuery={searchQuery} onSearchChange={onSearchChange} />
        </div>
      )}
      <MobileHeaderRow showFilters={showFilters} searchQuery={searchQuery} onSearchChange={onSearchChange} city={city} cities={cities} onCityChange={onCityChange} />
      {showFilters && onCategoryChange && <CategoryTabs value={category} onChange={onCategoryChange} />}
    </header>
  );
}

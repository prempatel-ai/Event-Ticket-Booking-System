import { Link } from 'react-router-dom';
import { BrandLogo, Button } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { CategoryTabs } from './CategoryTabs.jsx';
import { CityMenu } from './CityMenu.jsx';
import { SearchField } from './SearchField.jsx';
import { SearchPill } from './SearchPill.jsx';
import { UserNotifications } from './UserNotifications.jsx';

const MOBILE_DATES = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'month', label: 'This month' },
];

function MobileHeaderRow({ showFilters, searchQuery, onSearchChange, city, cities, onCityChange, datePreset, onDateChange }) {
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
        <div className="px-4 pb-2.5 space-y-2.5">
          <div className="flex items-center rounded-12 border border-solid border-field bg-surface shadow-hairline pl-1 pr-1 min-w-0">
            <SearchField value={searchQuery} onChange={onSearchChange} className="min-w-0" />
            <div className="h-5 w-px bg-line shrink-0" aria-hidden="true" />
            <CityMenu city={city} cities={cities} onChange={onCityChange} compact />
          </div>
          {onDateChange && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
              {MOBILE_DATES.map((opt) => (
                <Button
                  key={opt.value}
                  variant={datePreset === opt.value ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => onDateChange(opt.value)}
                  className="shrink-0 whitespace-nowrap min-h-8 h-8 px-3 rounded-10 text-12"
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          )}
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
      <MobileHeaderRow showFilters={showFilters} searchQuery={searchQuery} onSearchChange={onSearchChange} city={city} cities={cities} onCityChange={onCityChange} datePreset={datePreset} onDateChange={onDateChange} />
      {showFilters && onCategoryChange && <CategoryTabs value={category} onChange={onCategoryChange} />}
    </header>
  );
}

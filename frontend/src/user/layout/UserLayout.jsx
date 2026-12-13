import { Link } from 'react-router-dom';
import { CategoryTabs } from './CategoryTabs.jsx';
import { Header } from './Header.jsx';

/** Shared public shell for user-facing discovery, detail, checkout, and booking pages. */
export function UserLayout({
  children,
  searchQuery = '',
  onSearchChange,
  city = '',
  cities = [],
  onCityChange,
  category = 'all',
  onCategoryChange,
  showFilters = false,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Header
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        city={city}
        cities={cities}
        onCityChange={onCityChange}
        showFilters={showFilters}
      />
      {showFilters && onCategoryChange && <CategoryTabs value={category} onChange={onCategoryChange} />}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-12 text-muted sm:px-6">
          <span>EventHub</span>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-muted hover:text-ink no-underline">
              Events
            </Link>
            <Link to="/bookings" className="text-muted hover:text-ink no-underline">
              My bookings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

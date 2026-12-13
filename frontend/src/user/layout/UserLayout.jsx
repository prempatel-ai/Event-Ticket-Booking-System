import { CategoryTabs } from './CategoryTabs.jsx';
import { Footer } from './Footer.jsx';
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
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6">{children}</main>
      <Footer />
    </div>
  );
}

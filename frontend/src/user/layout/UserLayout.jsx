import { useEffect } from 'react';
import { Footer } from './Footer.jsx';
import { Header } from './Header.jsx';

/** Shared public shell matching AirHome / AirEvent white canvas and 1280px rhythm. */
export function UserLayout({
  children,
  searchQuery = '',
  onSearchChange,
  city = '',
  cities = [],
  onCityChange,
  datePreset = 'any',
  onDateChange,
  category = 'all',
  onCategoryChange,
  showFilters = false,
}) {
  useEffect(() => {
    document.title = 'EventHub — Live Events & Tickets';
  }, []);
  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <Header
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        city={city}
        cities={cities}
        onCityChange={onCityChange}
        datePreset={datePreset}
        onDateChange={onDateChange}
        category={category}
        onCategoryChange={onCategoryChange}
        showFilters={showFilters}
      />
      <main className="box-border mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6 sm:py-8 lg:px-10">{children}</main>
      <Footer />
    </div>
  );
}

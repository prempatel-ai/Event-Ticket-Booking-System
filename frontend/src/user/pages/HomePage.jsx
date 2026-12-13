import { useState } from 'react';
import { Button, EmptyState, ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { EventFilters } from '../components/EventFilters.jsx';
import { EventGrid } from '../components/EventGrid.jsx';
import { EventGridSkeleton } from '../components/skeletons/EventGridSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { useHomeEvents } from './useHomeEvents.js';

function HomeSections({ visible, active, city, filters, onUpdateFilters, onResetFilters }) {
  const [showFiltersBar, setShowFiltersBar] = useState(false);
  const [showAllWeek, setShowAllWeek] = useState(false);
  const showSplit = !active && !city && !showAllWeek && visible.length > 4;
  const thisWeek = showSplit ? visible.slice(0, 4) : visible;
  const more = showSplit ? visible.slice(4) : [];

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {showSplit ? (
            <SectionTitle className="text-24">Happening this week</SectionTitle>
          ) : (
            <PageTitle className="text-24">{city ? `Events in ${city}` : 'Events'}</PageTitle>
          )}
          <div className="flex items-center gap-4">
            <Button variant="plain" size="sm" onClick={() => setShowFiltersBar((v) => !v)} className="text-14 font-semibold text-ink-2">
              {showFiltersBar || active ? 'Hide filters' : 'Filters'}
            </Button>
            {showSplit && (
              <Button variant="plain" size="sm" onClick={() => setShowAllWeek(true)} className="text-14 font-semibold text-ink underline">
                Show all
              </Button>
            )}
          </div>
        </div>
        {(showFiltersBar || active) && (
          <EventFilters filters={filters} onChange={onUpdateFilters} onReset={onResetFilters} hasActiveFilters={active} />
        )}
        {showSplit && <h1 className="sr-only">Events</h1>}
        <EventGrid events={thisWeek} />
      </div>
      {more.length > 0 && (
        <div className="space-y-5">
          <SectionTitle className="text-24">More to explore</SectionTitle>
          <EventGrid events={more} />
        </div>
      )}
    </div>
  );
}

/** Public AirHome event discovery page with floating search pill, icon tabs, and 4-column grid. */
export function HomePage() {
  const { filters, visible, cities, active, loading, error, reload, updateFilters, resetFilters } = useHomeEvents();

  return (
    <UserLayout
      showFilters
      searchQuery={filters.q}
      onSearchChange={(q) => updateFilters({ q })}
      city={filters.city}
      cities={cities}
      onCityChange={(city) => updateFilters({ city })}
      datePreset={filters.datePreset}
      onDateChange={(datePreset) => updateFilters({ datePreset })}
      category={filters.category}
      onCategoryChange={(category) => updateFilters({ category })}
    >
      {error && <ErrorBanner message={error} onRetry={reload} />}
      {loading && visible.length === 0 && <EventGridSkeleton count={8} />}
      {!loading && !error && visible.length === 0 && (
        <div className="space-y-4">
          <PageTitle className="text-24">{filters.city ? `Events in ${filters.city}` : 'Events'}</PageTitle>
          <EmptyState message="No events match your filters." actionLabel={active ? 'Reset filters' : undefined} onAction={active ? resetFilters : undefined} />
        </div>
      )}
      {!error && visible.length > 0 && (
        <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : ''}>
          <HomeSections visible={visible} active={active} city={filters.city} filters={filters} onUpdateFilters={updateFilters} onResetFilters={resetFilters} />
        </div>
      )}
    </UserLayout>
  );
}

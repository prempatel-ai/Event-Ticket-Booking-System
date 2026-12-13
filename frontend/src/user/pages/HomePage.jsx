import { EmptyState, ErrorBanner, PageTitle } from '../../ui/index.js';
import { EventFilters } from '../components/EventFilters.jsx';
import { EventGrid } from '../components/EventGrid.jsx';
import { EventGridSkeleton } from '../components/skeletons/EventGridSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { useHomeEvents } from './useHomeEvents.js';

/** Public event discovery page with floating search pill, icon tabs, and 4-column AirHome grid. */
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
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <PageTitle className="text-24">{filters.city ? `Events in ${filters.city}` : 'Events'}</PageTitle>
          {!loading && !error && <span className="text-14 text-muted tabular-nums">{visible.length} events</span>}
        </div>
        <EventFilters filters={filters} onChange={updateFilters} onReset={resetFilters} hasActiveFilters={active} />
        {error && <ErrorBanner message={error} onRetry={reload} />}
        {loading && visible.length === 0 && <EventGridSkeleton count={8} />}
        {!loading && !error && visible.length === 0 && (
          <EmptyState message="No events match your filters." actionLabel={active ? 'Reset filters' : undefined} onAction={active ? resetFilters : undefined} />
        )}
        {!error && visible.length > 0 && (
          <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : ''}>
            <EventGrid events={visible} />
          </div>
        )}
      </div>
    </UserLayout>
  );
}

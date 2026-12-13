import { useState } from 'react';
import { Button, EmptyState, ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { EventGrid } from '../components/EventGrid.jsx';
import { EventGridSkeleton } from '../components/skeletons/EventGridSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { CATEGORY_LABELS } from '../model/eventModel.js';
import { useHomeEvents } from './useHomeEvents.js';

const DATE_HEADINGS = {
  today: 'Today',
  weekend: 'This weekend',
  month: 'This month',
};

function sectionHeading(filters) {
  if (filters.city) return `Events in ${filters.city}`;
  if (filters.category !== 'all') return CATEGORY_LABELS[filters.category] || 'Happening this week';
  if (filters.q) return `Results for “${filters.q}”`;
  if (filters.datePreset) return DATE_HEADINGS[filters.datePreset] || 'Happening this week';
  return 'Happening this week';
}

function HomeSections({ visible, active, filters, onResetFilters }) {
  const [showAllWeek, setShowAllWeek] = useState(false);
  const showSplit = !active && !showAllWeek && visible.length > 4;
  const thisWeek = showSplit ? visible.slice(0, 4) : visible;
  const more = showSplit ? visible.slice(4) : [];

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <PageTitle className="text-20 sm:text-24">
              {showSplit ? 'Happening this week' : sectionHeading(filters)}
            </PageTitle>
            {active && (
              <span className="text-12 sm:text-13 font-medium text-muted tabular-nums whitespace-nowrap">
                {visible.length} {visible.length === 1 ? 'event' : 'events'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {active && (
              <Button variant="ghost" size="sm" onClick={onResetFilters} className="whitespace-nowrap">
                Clear filters
              </Button>
            )}
            {showSplit && (
              <Button variant="ghost" size="sm" onClick={() => setShowAllWeek(true)} className="whitespace-nowrap">
                Show all
              </Button>
            )}
          </div>
        </div>
        <EventGrid events={thisWeek} />
      </div>
      {more.length > 0 && (
        <div className="space-y-4 sm:space-y-5">
          <SectionTitle className="text-20 sm:text-24">More to explore</SectionTitle>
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
      {loading && <EventGridSkeleton count={8} />}
      {!loading && !error && visible.length === 0 && (
        <div className="space-y-4">
          <PageTitle className="text-24">{sectionHeading(filters)}</PageTitle>
          <EmptyState message="No events match your filters." actionLabel={active ? 'Reset filters' : undefined} onAction={active ? resetFilters : undefined} />
        </div>
      )}
      {!loading && !error && visible.length > 0 && (
        <HomeSections visible={visible} active={active} filters={filters} onResetFilters={resetFilters} />
      )}
    </UserLayout>
  );
}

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
    <div className="space-y-10">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <PageTitle className="text-24">
            {showSplit ? 'Happening this week' : sectionHeading(filters)}
          </PageTitle>
          <div className="flex items-center gap-4">
            {active && (
              <Button variant="plain" size="sm" onClick={onResetFilters} className="text-14 font-semibold text-brand">
                Clear filters
              </Button>
            )}
            {showSplit && (
              <Button variant="plain" size="sm" onClick={() => setShowAllWeek(true)} className="text-14 font-semibold text-ink">
                Show all
              </Button>
            )}
          </div>
        </div>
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
          <PageTitle className="text-24">{sectionHeading(filters)}</PageTitle>
          <EmptyState message="No events match your filters." actionLabel={active ? 'Reset filters' : undefined} onAction={active ? resetFilters : undefined} />
        </div>
      )}
      {!error && visible.length > 0 && (
        <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : ''}>
          <HomeSections visible={visible} active={active} filters={filters} onResetFilters={resetFilters} />
        </div>
      )}
    </UserLayout>
  );
}

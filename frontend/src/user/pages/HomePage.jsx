import { useMemo } from 'react';
import { useFeaturedEvents } from '../../lib/useFeaturedEvents.js';
import { Button, EmptyState, ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { EventGrid } from '../components/EventGrid.jsx';
import { FeaturedCarousel } from '../components/FeaturedCarousel.jsx';
import { EventGridSkeleton } from '../components/skeletons/EventGridSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { CATEGORIES, CATEGORY_LABELS } from '../model/eventModel.js';
import { useHomeEvents } from './useHomeEvents.js';

const DATE_HEADINGS = { today: 'Today', weekend: 'This weekend', month: 'This month' };

function sectionHeading(filters) {
  if (filters.city) return `Events in ${filters.city}`;
  if (filters.category !== 'all') return CATEGORY_LABELS[filters.category] || 'Featured shows';
  if (filters.q) return `Results for “${filters.q}”`;
  if (filters.datePreset) return DATE_HEADINGS[filters.datePreset] || 'Featured shows';
  return 'Featured shows';
}

function FilteredSection({ visible, filters, onResetFilters }) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <PageTitle className="text-20 sm:text-24">{sectionHeading(filters)}</PageTitle>
          <span className="text-12 sm:text-13 font-medium text-muted tabular-nums whitespace-nowrap">
            {visible.length} {visible.length === 1 ? 'event' : 'events'}
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={onResetFilters} className="whitespace-nowrap shrink-0">
          Clear filters
        </Button>
      </div>
      <EventGrid events={visible} />
    </div>
  );
}

const HOME_CATEGORY_ORDER = ['movie', ...CATEGORIES.filter((c) => c !== 'all' && c !== 'movie')];

function CategorySections({ visible, onSelectCategory }) {
  const { isFeatured } = useFeaturedEvents();
  const featured = useMemo(() => {
    const picked = visible.filter((e) => isFeatured(e.id));
    return picked.length > 0 ? picked : visible.slice(0, 4);
  }, [visible, isFeatured]);

  const groups = useMemo(
    () =>
      HOME_CATEGORY_ORDER.map((cat) => ({ cat, label: CATEGORY_LABELS[cat], items: visible.filter((e) => e.category === cat) })).filter((g) => g.items.length > 0),
    [visible]
  );

  return (
    <div className="space-y-8 sm:space-y-10">
      <h1 className="sr-only">Discover events</h1>
      <FeaturedCarousel events={featured} />
      {groups.map((g) => (
        <section key={g.cat} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle className="text-20 sm:text-24">{g.label}</SectionTitle>
            <Button variant="ghost" size="sm" onClick={() => onSelectCategory(g.cat)} className="whitespace-nowrap shrink-0">
              See all
            </Button>
          </div>
          <EventGrid events={g.items.slice(0, 4)} />
        </section>
      ))}
    </div>
  );
}

/** Public AirHome event discovery page with Featured Shows banner and category-wise sections. */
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
          {active ? <PageTitle className="text-24">{sectionHeading(filters)}</PageTitle> : <h1 className="sr-only">Discover events</h1>}
          <EmptyState message="No events match your filters." actionLabel={active ? 'Reset filters' : undefined} onAction={active ? resetFilters : undefined} />
        </div>
      )}
      {!loading && !error && visible.length > 0 && (
        active ? <FilteredSection visible={visible} filters={filters} onResetFilters={resetFilters} /> : <CategorySections visible={visible} onSelectCategory={(category) => updateFilters({ category })} />
      )}
    </UserLayout>
  );
}

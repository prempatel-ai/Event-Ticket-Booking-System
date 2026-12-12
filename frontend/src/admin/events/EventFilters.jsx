import { Button, FilterChips, Icon, Input, Select } from '../../ui/index.js';
import { CATEGORIES, SORT_OPTIONS } from './constants.js';

const STATUS_TABS = [
  ['', 'All', 'all'],
  ['upcoming', 'Upcoming', 'upcoming'],
  ['sold_out', 'Sold out', 'sold_out'],
  ['started', 'Started', 'started'],
  ['past', 'Past', 'past'],
];

function MobileSelects({ p, catOptions }) {
  if (!p.showMobileFilters) return null;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        aria-label="Category"
        options={catOptions}
        value={p.category}
        onChange={(e) => p.onCategory(e.target.value)}
      />
      <Select
        aria-label="Sort"
        options={SORT_OPTIONS}
        value={p.sort}
        onChange={(e) => p.onSort(e.target.value)}
      />
    </div>
  );
}

function MobileFilters({ p, statusOptions, catOptions }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        <Input
          leadingIcon="search"
          aria-label="Search events"
          placeholder="Name, venue, city or code"
          value={p.search}
          onChange={(e) => p.onSearch(e.target.value)}
          className="flex-1"
        />
        <Button variant="ghost" iconOnly aria-label="Filters" onClick={p.onToggleMobileFilters}>
          <Icon name="filter" size={20} />
        </Button>
      </div>
      <MobileSelects p={p} catOptions={catOptions} />
      <FilterChips
        label="Filter by status"
        variant="pills"
        options={statusOptions}
        value={p.status}
        onChange={p.onStatus}
        className="-mx-4 px-4"
      />
    </div>
  );
}

function DesktopFilters({ p, statusOptions, catOptions }) {
  return (
    <>
      <FilterChips
        label="Filter by status"
        variant="underline"
        options={statusOptions}
        value={p.status}
        onChange={p.onStatus}
        className={p.embedded ? 'mt-4' : undefined}
      />
      <div className="flex gap-3 my-4 flex-wrap lg:flex-nowrap items-center">
        <div className="flex-1 min-w-40 max-w-96">
          <Input
            leadingIcon="search"
            aria-label="Search events"
            placeholder="Search by name, venue, city or code"
            value={p.search}
            onChange={(e) => p.onSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Category"
          options={catOptions}
          value={p.category}
          onChange={(e) => p.onCategory(e.target.value)}
          className="w-44 shrink-0"
        />
        <Select
          aria-label="Sort"
          options={SORT_OPTIONS}
          value={p.sort}
          onChange={(e) => p.onSort(e.target.value)}
          className="w-56 shrink-0 ml-auto"
        />
      </div>
    </>
  );
}

/** Search, category, sort, and status filter bar for desktop and mobile EventsPanel. */
export function EventFilters(p) {
  const statusOptions = STATUS_TABS.map(([value, label, key]) => ({
    value,
    label,
    count: p.counts?.[key] ?? 0,
  }));
  const catOptions = [{ value: '', label: 'All categories' }, ...CATEGORIES];
  return p.isDesktop ? (
    <DesktopFilters p={p} statusOptions={statusOptions} catOptions={catOptions} />
  ) : (
    <MobileFilters p={p} statusOptions={statusOptions} catOptions={catOptions} />
  );
}

import { useState } from 'react';
import { Badge, Button, Checkbox } from '../../ui/index.js';
import { OptionMenu, PriceMenu } from './FilterMenus.jsx';
import { FiltersSheet } from './FiltersSheet.jsx';

const DATE_OPTIONS = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'month', label: 'This month' },
];

const SORT_OPTIONS = [
  { value: 'soonest', label: 'Date, soonest' },
  { value: 'price_asc', label: 'Price, low to high' },
  { value: 'price_desc', label: 'Price, high to low' },
];

/** Popover-based filter bar on desktop and BottomSheet trigger on mobile (zero native selects). */
export function EventFilters({ filters, onChange, onReset, hasActiveFilters }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const count = [filters.datePreset !== 'any', filters.pricePreset !== 'any', filters.availableOnly, filters.sort !== 'soonest'].filter(Boolean).length;

  return (
    <div className="space-y-2">
      <div className="hidden md:flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <OptionMenu label="Date" value={filters.datePreset} options={DATE_OPTIONS} onChange={(datePreset) => onChange({ datePreset })} />
          <PriceMenu minPrice={filters.minPrice} maxPrice={filters.maxPrice} pricePreset={filters.pricePreset} onApply={onChange} />
          <Checkbox label="Available only" checked={filters.availableOnly} onChange={(availableOnly) => onChange({ availableOnly })} />
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && <Button variant="plain" size="sm" onClick={onReset}>Clear all</Button>}
          <OptionMenu label="Sort" value={filters.sort} options={SORT_OPTIONS} onChange={(sort) => onChange({ sort })} />
        </div>
      </div>
      <div className="flex md:hidden items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setSheetOpen(true)}>
          <span>Filters</span>
          {count > 0 && <Badge tone="brand">{count}</Badge>}
        </Button>
        {hasActiveFilters && <Button variant="plain" size="sm" onClick={onReset}>Clear all</Button>}
      </div>
      <FiltersSheet open={sheetOpen} onClose={() => setSheetOpen(false)} filters={filters} dateOptions={DATE_OPTIONS} sortOptions={SORT_OPTIONS} onChange={onChange} onReset={onReset} />
    </div>
  );
}

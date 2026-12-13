import { Button, Checkbox, Select } from '../../ui/index.js';

const DATE_OPTIONS = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'month', label: 'This month' },
];

const PRICE_OPTIONS = [
  { value: 'any', label: 'Any price' },
  { value: 'free', label: 'Free' },
  { value: 'under500', label: 'Under ₹500' },
  { value: '500to1500', label: '₹500 – ₹1,500' },
  { value: '1500plus', label: '₹1,500+' },
];

const SORT_OPTIONS = [
  { value: 'soonest', label: 'Date: soonest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

/** Compact filter toolbar for date, price, availability, and sort order. */
export function EventFilters({ filters, onChange, onReset, hasActiveFilters }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-10 border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Date filter" value={filters.datePreset} onChange={(e) => onChange({ datePreset: e.target.value })} options={DATE_OPTIONS} className="w-36" />
        <Select aria-label="Price filter" value={filters.pricePreset} onChange={(e) => onChange({ pricePreset: e.target.value })} options={PRICE_OPTIONS} className="w-40" />
        <Checkbox label="Available only" checked={filters.availableOnly} onChange={(checked) => onChange({ availableOnly: checked })} />
      </div>
      <div className="flex items-center gap-2">
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            Reset
          </Button>
        )}
        <Select aria-label="Sort events" value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })} options={SORT_OPTIONS} className="w-44" />
      </div>
    </div>
  );
}

import { BottomSheet, Button, Checkbox } from '../../ui/index.js';
import { OptionMenu, PriceMenu } from './FilterMenus.jsx';

/** Mobile BottomSheet containing event filter controls. */
export function FiltersSheet({ open, onClose, filters, dateOptions, sortOptions, onChange, onReset }) {
  return (
    <BottomSheet open={open} onClose={onClose} titleId="mobile-filters-title">
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="mobile-filters-title" className="text-18 font-semibold text-ink">Filters</h2>
          <Button variant="plain" size="sm" onClick={onReset}>Clear all</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionMenu label="Date" value={filters.datePreset} options={dateOptions} onChange={(datePreset) => onChange({ datePreset })} />
          <PriceMenu minPrice={filters.minPrice} maxPrice={filters.maxPrice} pricePreset={filters.pricePreset} onApply={onChange} />
          <OptionMenu label="Sort" value={filters.sort} options={sortOptions} onChange={(sort) => onChange({ sort })} />
        </div>
        <Checkbox label="Available only" checked={filters.availableOnly} onChange={(availableOnly) => onChange({ availableOnly })} />
        <Button variant="primary" className="w-full" onClick={onClose}>Show results</Button>
      </div>
    </BottomSheet>
  );
}

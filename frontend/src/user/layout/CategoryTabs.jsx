import { FilterChips } from '../../ui/index.js';
import { CATEGORIES, CATEGORY_LABELS } from '../model/eventModel.js';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }));

/** Horizontal category tabs matching EventHub underline tab styling. */
export function CategoryTabs({ value, onChange }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto max-w-6xl overflow-x-auto px-4 sm:px-6">
        <FilterChips
          label="Event categories"
          options={CATEGORY_OPTIONS}
          value={value}
          onChange={onChange}
          variant="underline"
        />
      </div>
    </div>
  );
}

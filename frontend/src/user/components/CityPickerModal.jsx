import { useState } from 'react';
import { Icon, Modal } from '../../ui/index.js';

const POPULAR_CITIES = [
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Hyderabad',
  'Chandigarh',
  'Ahmedabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Kochi',
];

/** BookMyShow-style city selector modal. */
export function CityPickerModal({ open, city, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? POPULAR_CITIES.filter((c) => c.toLowerCase().includes(q))
    : POPULAR_CITIES;

  function pick(next) {
    onSelect(next);
    setQuery('');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} titleId="city-picker-title" className="w-[680px]">
      <div className="box-border p-6">
        <h2 id="city-picker-title" className="sr-only">
          Select your city
        </h2>

        <div className="flex h-11 items-center gap-2.5 rounded-10 border border-solid border-field bg-surface px-3.5 focus-within:border-brand">
          <Icon name="search" size={18} className="shrink-0 text-subtle" />
          <input
            aria-label="Search for your city"
            placeholder="Search for your city"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border-0 bg-transparent font-sans text-14 font-medium text-ink outline-none placeholder:text-subtle"
          />
        </div>

        <div className="mt-5 text-center text-13 font-semibold text-muted">Popular Cities</div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {filtered.map((c) => {
            const active = city === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => pick(c)}
                className={
                  active
                    ? 'cursor-pointer rounded-10 border border-solid border-brand bg-brand-soft px-3 py-3 text-center text-14 font-bold text-brand-ink'
                    : 'cursor-pointer rounded-10 border border-solid border-transparent bg-transparent px-3 py-3 text-center text-14 font-medium text-ink-2 hover:bg-canvas-alt hover:text-ink'
                }
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-0 border-t border-solid border-line-soft pt-4 text-center">
          <button
            type="button"
            onClick={() => pick('All cities')}
            className="cursor-pointer border-0 bg-transparent text-13 font-bold text-brand-ink hover:underline"
          >
            View All Cities
          </button>
        </div>
      </div>
    </Modal>
  );
}

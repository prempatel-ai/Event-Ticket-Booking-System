import { useState } from 'react';
import { Icon, Input, Modal } from '../../ui/index.js';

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
    <Modal open={open} onClose={onClose} titleId="city-picker-title" className="w-[720px]">
      <div className="box-border p-6">
        <h2 id="city-picker-title" className="sr-only">
          Select your city
        </h2>

        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-3 text-subtle">
            <Icon name="search" size={18} />
          </span>
          <Input
            aria-label="Search for your city"
            placeholder="Search for your city"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="mt-5 text-center text-13 font-semibold text-muted">Popular Cities</div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {filtered.map((c) => {
            const active = city === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => pick(c)}
                className={
                  active
                    ? 'flex cursor-pointer flex-col items-center gap-1.5 rounded-10 border border-solid border-brand bg-brand-soft px-2 py-3 text-13 font-bold text-brand-ink'
                    : 'flex cursor-pointer flex-col items-center gap-1.5 rounded-10 border border-solid border-line bg-surface px-2 py-3 text-13 font-medium text-ink-2 hover:border-ink hover:bg-canvas-alt'
                }
              >
                <span className="grid h-8 w-8 place-items-center rounded-8 bg-canvas-alt text-12 font-bold text-ink">
                  {c.slice(0, 2).toUpperCase()}
                </span>
                <span>{c}</span>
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

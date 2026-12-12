import { useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button, Icon, Input, Modal, Muted, Select } from '../../ui/index.js';

const HISTOGRAM = [22, 38, 56, 74, 92, 100, 82, 66, 50, 38, 26, 18];
const DATE_OPTIONS = [
  { id: '', label: 'Any date' },
  { id: 'today', label: 'Today' },
  { id: 'weekend', label: 'This weekend' },
];
const TIME_OPTIONS = [
  { id: '', label: 'Any time' },
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
];
const LANGUAGES = ['English', 'Hindi', 'Marathi'];
const PRICE_PRESETS = [
  { label: 'Under ₹500', min: 0, max: 500 },
  { label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { label: '₹1,000+', min: 1000, max: 2000 },
];
const VENUES = [
  'PVR Phoenix',
  'Comedy Cellar Hall',
  'Open Air Ground',
  'Kala Mandir',
  'Expo Centre',
  'City Stadium',
  'Studio 9',
  'Cinépolis',
];

function FilterPill({ label, active, open, onClick }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className={
        active
          ? 'inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-10 border border-solid border-brand bg-brand-soft px-3.5 text-14 font-semibold text-brand-ink'
          : 'inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-10 border border-solid border-field bg-surface px-3.5 text-14 font-semibold text-ink-2 hover:bg-canvas-alt'
      }
    >
      <span>{label}</span>
      <span className="text-11">▾</span>
    </button>
  );
}

/** Rich filter toolbar with Date, Price range, Venue, Hide sold out, and Sort. */
export function EventFilterBar({
  dateFilter,
  onDateChange,
  timeOfDay,
  onTimeOfDayChange,
  language,
  onLanguageChange,
  sellingFastOnly,
  onSellingFastChange,
  minPrice,
  maxPrice,
  onPriceChange,
  venue,
  onVenueChange,
  hideSoldOut,
  onHideSoldOutChange,
  sort,
  onSortChange,
  onClearAll,
  resultCount,
}) {
  const [openMenu, setOpenMenu] = useState('');
  const [draftMin, setDraftMin] = useState(minPrice ?? 0);
  const [draftMax, setDraftMax] = useState(maxPrice ?? 2000);

  const activeCount =
    (dateFilter ? 1 : 0) +
    (timeOfDay ? 1 : 0) +
    (language ? 1 : 0) +
    (sellingFastOnly ? 1 : 0) +
    (minPrice !== null || maxPrice !== null ? 1 : 0) +
    (venue ? 1 : 0) +
    (hideSoldOut ? 1 : 0);

  const priceLabel =
    maxPrice !== null
      ? `Price: up to ${formatPrice(maxPrice)}`
      : minPrice !== null
        ? `Price: from ${formatPrice(minPrice)}`
        : 'Price';

  const dateLabel = DATE_OPTIONS.find((d) => d.id === dateFilter)?.label || 'Date';

  function toggle(name) {
    setOpenMenu((prev) => (prev === name ? '' : name));
    if (name === 'price') {
      setDraftMin(minPrice ?? 0);
      setDraftMax(maxPrice ?? 2000);
    }
  }

  return (
    <div
      role="toolbar"
      aria-label="Filter events"
      className="relative flex flex-wrap items-center gap-2.5"
    >
      <button
        type="button"
        onClick={() => toggle('all')}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-10 border border-solid border-ink bg-ink px-3.5 text-14 font-semibold text-surface"
      >
        <Icon name="filter" size={16} />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="rounded-6 bg-brand px-1.5 py-0.5 text-12 font-bold text-surface">
            {activeCount}
          </span>
        )}
      </button>

      <Modal open={openMenu === 'all'} onClose={() => setOpenMenu('')} titleId="all-filters-title">
        <div className="box-border p-6">
          <div className="flex items-center justify-between">
            <h2 id="all-filters-title" className="m-0 text-18 font-bold text-ink">
              All filters
            </h2>
            <button
              type="button"
              onClick={() => setOpenMenu('')}
              aria-label="Close"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-8 border-0 bg-transparent text-muted hover:bg-canvas-alt hover:text-ink"
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-5">
            <div>
              <div className="mb-2 text-13 font-bold text-ink">Date</div>
              <div className="flex flex-wrap gap-2">
                {DATE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id || 'any'}
                    type="button"
                    onClick={() => onDateChange(opt.id)}
                    className={
                      dateFilter === opt.id
                        ? 'cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft px-3.5 py-2 text-13 font-bold text-brand-ink'
                        : 'cursor-pointer rounded-8 border border-solid border-field bg-surface px-3.5 py-2 text-13 font-medium text-ink-2 hover:bg-canvas-alt'
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-13 font-bold text-ink">Time of day</div>
              <div className="flex flex-wrap gap-2">
                {TIME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id || 'any'}
                    type="button"
                    onClick={() => onTimeOfDayChange(opt.id)}
                    className={
                      timeOfDay === opt.id
                        ? 'cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft px-3.5 py-2 text-13 font-bold text-brand-ink'
                        : 'cursor-pointer rounded-8 border border-solid border-field bg-surface px-3.5 py-2 text-13 font-medium text-ink-2 hover:bg-canvas-alt'
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-13 font-bold text-ink">Language</div>
              <div className="flex flex-wrap gap-2">
                {['', ...LANGUAGES].map((lang) => (
                  <button
                    key={lang || 'all'}
                    type="button"
                    onClick={() => onLanguageChange(lang)}
                    className={
                      language === lang
                        ? 'cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft px-3.5 py-2 text-13 font-bold text-brand-ink'
                        : 'cursor-pointer rounded-8 border border-solid border-field bg-surface px-3.5 py-2 text-13 font-medium text-ink-2 hover:bg-canvas-alt'
                    }
                  >
                    {lang || 'All'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-13 font-bold text-ink">Venue</div>
              <Select value={venue} onChange={(e) => onVenueChange(e.target.value)}>
                <option value="">All venues</option>
                {VENUES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="m-0 flex cursor-pointer items-center gap-2.5 text-14 font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={hideSoldOut}
                  onChange={(e) => onHideSoldOutChange(e.target.checked)}
                  className="m-0 h-4 w-4 accent-brand"
                />
                Hide sold out events
              </label>
              <label className="m-0 flex cursor-pointer items-center gap-2.5 text-14 font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={sellingFastOnly}
                  onChange={(e) => onSellingFastChange(e.target.checked)}
                  className="m-0 h-4 w-4 accent-brand"
                />
                Selling fast only
              </label>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-0 border-t border-solid border-line-soft pt-4">
            <button
              type="button"
              onClick={onClearAll}
              className="cursor-pointer border-0 bg-transparent text-14 font-bold text-brand-ink"
            >
              Clear all
            </button>
            <Button onClick={() => setOpenMenu('')}>Show {resultCount} events</Button>
          </div>
        </div>
      </Modal>

      <div className="relative">
        <FilterPill
          label={dateFilter ? dateLabel : 'Date'}
          active={Boolean(dateFilter)}
          open={openMenu === 'date'}
          onClick={() => toggle('date')}
        />
        {openMenu === 'date' && (
          <div className="absolute left-0 top-12 z-20 w-48 rounded-12 border border-solid border-line bg-surface p-2 shadow-modal">
            {DATE_OPTIONS.map((opt) => (
              <button
                key={opt.id || 'any'}
                type="button"
                onClick={() => {
                  onDateChange(opt.id);
                  setOpenMenu('');
                }}
                className={
                  dateFilter === opt.id
                    ? 'block w-full cursor-pointer rounded-8 border-0 bg-brand-soft px-3 py-2 text-left text-14 font-bold text-brand-ink'
                    : 'block w-full cursor-pointer rounded-8 border-0 bg-transparent px-3 py-2 text-left text-14 text-ink-2 hover:bg-canvas-alt'
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <FilterPill
          label={priceLabel}
          active={minPrice !== null || maxPrice !== null}
          open={openMenu === 'price'}
          onClick={() => toggle('price')}
        />
        {openMenu === 'price' && (
          <div
            role="dialog"
            aria-label="Price range"
            className="absolute left-0 top-12 z-20 w-[320px] rounded-12 border border-solid border-line bg-surface p-5 shadow-modal"
          >
            <div className="flex items-baseline justify-between">
              <b className="text-15 text-ink">Price range</b>
              <Muted size={12}>Per ticket</Muted>
            </div>

            <div className="mt-3.5 flex h-12 items-end gap-1" aria-hidden="true">
              {HISTOGRAM.map((h, i) => {
                const bucketMax = ((i + 1) / HISTOGRAM.length) * 2000;
                const inRange = bucketMax >= draftMin && bucketMax <= draftMax + 150;
                return (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className={`flex-1 rounded-2 ${inRange ? 'bg-brand-soft' : 'bg-line'}`}
                  />
                );
              })}
            </div>

            <input
              type="range"
              aria-label="Maximum price slider"
              min={0}
              max={2000}
              step={50}
              value={draftMax}
              onChange={(e) => setDraftMax(Number(e.target.value))}
              className="mt-2 w-full accent-brand"
            />

            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setDraftMin(p.min);
                    setDraftMax(p.max);
                  }}
                  className="cursor-pointer rounded-8 border border-solid border-field bg-surface px-2.5 py-1 text-12 font-semibold text-ink-2 hover:bg-canvas-alt"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div>
                <Muted size={12}>Min</Muted>
                <Input
                  type="number"
                  min={0}
                  max={draftMax}
                  value={draftMin}
                  onChange={(e) => setDraftMin(Number(e.target.value) || 0)}
                  className="mt-1 min-h-10"
                />
              </div>
              <Muted size={13} className="pb-2.5">
                to
              </Muted>
              <div>
                <Muted size={12}>Max</Muted>
                <Input
                  type="number"
                  min={draftMin}
                  max={5000}
                  value={draftMax}
                  onChange={(e) => setDraftMax(Number(e.target.value) || 0)}
                  className="mt-1 min-h-10"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-0 border-t border-solid border-line-soft pt-3.5">
              <button
                type="button"
                onClick={() => {
                  onPriceChange(null, null);
                  setOpenMenu('');
                }}
                className="cursor-pointer border-0 bg-transparent text-14 font-bold text-brand-ink"
              >
                Clear
              </button>
              <Button
                onClick={() => {
                  onPriceChange(draftMin > 0 ? draftMin : null, draftMax < 2000 ? draftMax : null);
                  setOpenMenu('');
                }}
                className="min-h-10"
              >
                Show {resultCount} events
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="relative">
        <FilterPill
          label={venue || 'Venue'}
          active={Boolean(venue)}
          open={openMenu === 'venue'}
          onClick={() => toggle('venue')}
        />
        {openMenu === 'venue' && (
          <div className="absolute left-0 top-12 z-20 w-56 rounded-12 border border-solid border-line bg-surface p-2 shadow-modal">
            <button
              type="button"
              onClick={() => {
                onVenueChange('');
                setOpenMenu('');
              }}
              className={
                !venue
                  ? 'block w-full cursor-pointer rounded-8 border-0 bg-brand-soft px-3 py-2 text-left text-14 font-bold text-brand-ink'
                  : 'block w-full cursor-pointer rounded-8 border-0 bg-transparent px-3 py-2 text-left text-14 text-ink-2 hover:bg-canvas-alt'
              }
            >
              All venues
            </button>
            {VENUES.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  onVenueChange(v);
                  setOpenMenu('');
                }}
                className={
                  venue === v
                    ? 'block w-full cursor-pointer rounded-8 border-0 bg-brand-soft px-3 py-2 text-left text-14 font-bold text-brand-ink'
                    : 'block w-full cursor-pointer rounded-8 border-0 bg-transparent px-3 py-2 text-left text-14 text-ink-2 hover:bg-canvas-alt'
                }
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="m-0 inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-10 border border-solid border-field bg-surface px-3.5 text-14 font-semibold text-ink-2">
        <input
          type="checkbox"
          checked={hideSoldOut}
          onChange={(e) => onHideSoldOutChange(e.target.checked)}
          className="m-0 h-4 w-4 accent-brand"
        />
        Hide sold out
      </label>

      <Select
        aria-label="Sort"
        value={sort}
        onChange={(e) => onSortChange(e.target.value)}
        className="ml-auto w-auto min-w-[180px]"
      >
        <option value="soonest">Sort: Soonest first</option>
        <option value="price_asc">Price: Low to high</option>
        <option value="price_desc">Price: High to low</option>
      </Select>
    </div>
  );
}

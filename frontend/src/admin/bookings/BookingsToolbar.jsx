import { Input, Select } from '../../ui/index.js';

const RANGES = [
  { value: '30d', label: 'Last 30 days' },
  { value: '7d', label: 'Last 7 days' },
];

/** Search, event selector, and date range toolbar for BookingsPage. */
export function BookingsToolbar({ s }) {
  return (
    <div className="flex gap-3 my-4 flex-wrap items-center">
      <div className="flex-1 min-w-52">
        <Input
          leadingIcon="search"
          aria-label="Search bookings"
          placeholder="Search guest, email or reference"
          value={s.search}
          onChange={(e) => s.onSearch(e.target.value)}
        />
      </div>
      <Select
        aria-label="Event"
        options={s.eventOpts}
        value={s.eventId}
        onChange={(e) => s.onEvent(e.target.value)}
        className="w-40"
      />
      <Select
        aria-label="Date range"
        options={RANGES}
        value={s.range}
        onChange={(e) => s.onRange(e.target.value)}
        className="w-40"
      />
    </div>
  );
}

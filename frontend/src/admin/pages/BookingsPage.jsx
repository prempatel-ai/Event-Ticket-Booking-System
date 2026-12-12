import { cx } from '../../lib/cx.js';
import {
  Button,
  Card,
  EmptyState,
  InlineLoading,
  Input,
  Muted,
  PageTitle,
  Segmented,
  Select,
  StatCard,
} from '../../ui/index.js';
import { BookingDetailsPanel } from '../bookings/BookingDetailsPanel.jsx';
import { BookingsTable } from '../bookings/BookingsTable.jsx';
import { useBookingsState } from '../bookings/useBookingsState.js';
import { Pagination } from '../events/Pagination.jsx';

const RANGES = [
  { value: '30d', label: 'Last 30 days' },
  { value: '7d', label: 'Last 7 days' },
];

function BookingsHeader({ isDesktop, stats, onExport }) {
  return (
    <>
      <div className="flex justify-between items-end gap-4 flex-wrap">
        <div>
          <PageTitle>Bookings</PageTitle>
          {isDesktop && (
            <Muted size={17} className="mt-3 mb-0">
              Every booking, its price at purchase and its check-in status.
            </Muted>
          )}
        </div>
        <Button variant="ghost" onClick={onExport}>
          {isDesktop ? 'Export CSV' : 'Export'}
        </Button>
      </div>
      <Card padding="none" className={cx('grid', isDesktop ? 'grid-cols-4' : 'grid-cols-3')}>
        {stats.map((s, i) => (
          <StatCard
            key={s.label}
            {...s}
            compact={!isDesktop}
            className={i > 0 ? 'border-0 border-l border-solid border-line-soft' : undefined}
          />
        ))}
      </Card>
    </>
  );
}

function BookingsToolbar({ s }) {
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

function BookingsListCard({ s }) {
  return (
    <Card padding={s.isDesktop ? 'lg' : 'md'} className="flex-1 min-w-0">
      <Segmented
        label="Filter by booking status"
        options={s.tabs}
        value={s.status}
        onChange={s.onStatus}
      />
      <BookingsToolbar s={s} />
      {s.rows.length === 0 ? (
        <EmptyState
          message="No bookings match your filters."
          actionLabel="Clear filters"
          onAction={s.onClear}
        />
      ) : (
        <BookingsTable
          rows={s.visible}
          selectedId={s.active?.id}
          isDesktop={s.isDesktop}
          onSelect={s.setSelectedId}
        />
      )}
      <Pagination
        isDesktop={s.isDesktop}
        page={s.page}
        pageSize={s.pageSize}
        total={s.rows.length}
        visibleCount={s.visible.length}
        onPageChange={s.setPage}
        onLoadMore={() => s.setPage((p) => p + 1)}
      />
    </Card>
  );
}

/** Admin Bookings page with stats, filters, bookings table, and sticky details panel. */
export function BookingsPage() {
  const s = useBookingsState();
  if (s.loading) return <InlineLoading label="Loading bookings…" />;
  return (
    <div className="flex flex-col gap-6">
      <BookingsHeader isDesktop={s.isDesktop} stats={s.stats} onExport={s.onExport} />
      <div className={s.isDesktop ? 'flex gap-6 items-start' : 'flex flex-col gap-4'}>
        <BookingsListCard s={s} />
        {s.isDesktop && (
          <div className="w-80 xl:w-96 shrink-0">
            <BookingDetailsPanel booking={s.active} onCopy={s.onCopy} />
          </div>
        )}
      </div>
    </div>
  );
}

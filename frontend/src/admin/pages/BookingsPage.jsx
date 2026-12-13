import { cx } from '../../lib/cx.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, Card, EmptyState, Segmented, StatCard } from '../../ui/index.js';
import { TableSkeleton } from '../components/TableSkeleton.jsx';
import { BookingDetailsPanel } from '../bookings/BookingDetailsPanel.jsx';
import { BookingsTable } from '../bookings/BookingsTable.jsx';
import { BookingsToolbar } from '../bookings/BookingsToolbar.jsx';
import { useBookingsState } from '../bookings/useBookingsState.js';
import { Pagination } from '../events/Pagination.jsx';

function BookingsHeader({ isDesktop, stats = [], onExport }) {
  return (
    <>
      <PageHeader
        title="Bookings"
        actions={
          <Button variant="ghost" onClick={onExport}>
            {isDesktop ? 'Export CSV' : 'Export'}
          </Button>
        }
      />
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
        <div className={s.refreshing ? 'opacity-60 transition-opacity' : undefined}>
          <BookingsTable
            rows={s.visible}
            selectedId={s.active?.id}
            isDesktop={s.isDesktop}
            onSelect={s.setSelectedId}
          />
        </div>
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
  if (s.loading) {
    return (
      <div className="flex flex-col gap-6">
        <BookingsHeader isDesktop={s.isDesktop} stats={[]} onExport={s.onExport} />
        <Card padding={s.isDesktop ? 'lg' : 'md'}>
          <TableSkeleton rows={5} label="Loading bookings…" />
        </Card>
      </div>
    );
  }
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

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatCount, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, EmptyState, ErrorBanner, Input, PageTitle, Segmented, StatCard } from '../../ui/index.js';
import { cancelBooking, listMyBookings } from '../api/userApi.js';
import { BookingCard } from '../components/BookingCard.jsx';
import { CancelBookingModal } from '../components/CancelBookingModal.jsx';
import { BookingCardSkeleton } from '../components/skeletons/BookingCardSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'used', label: 'Used' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

function filterBookings(rows, tab, search = '') {
  const q = search.trim().toLowerCase();
  return rows.filter((b) => {
    if (tab === 'upcoming' && !(b.status === 'confirmed' && !b.checkedInAt && b.canCancel)) return false;
    if (tab === 'used' && !b.checkedInAt) return false;
    if (tab === 'past' && !(b.status === 'confirmed' && !b.checkedInAt && !b.canCancel)) return false;
    if (tab === 'cancelled' && b.status !== 'cancelled') return false;
    if (q && !`${b.reference} ${b.event.name} ${b.event.venue}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function BookingsSummary({ rows }) {
  const confirmed = rows.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmed.reduce((s, b) => s + b.tickets, 0);
  const totalSpent = confirmed.reduce((s, b) => s + b.totalPrice, 0);
  const usedCount = confirmed.filter((b) => Boolean(b.checkedInAt)).length;
  const stats = [
    { label: 'Active bookings', value: formatCount(confirmed.length), caption: `${totalTickets} total tickets` },
    { label: 'Checked in', value: formatCount(usedCount), caption: 'Passes scanned at gate' },
    { label: 'Total spent', value: formatPrice(totalSpent), caption: 'Confirmed orders' },
  ];
  return (
    <Card padding="none" className="grid grid-cols-1 sm:grid-cols-3">
      {stats.map((s, i) => (
        <StatCard
          key={s.label}
          {...s}
          className={i > 0 ? 'border-0 border-t sm:border-t-0 sm:border-l border-solid border-line-soft' : undefined}
        />
      ))}
    </Card>
  );
}

/** AirBookings protected user bookings list with summary stats, segmented tabs, search, and QR passes. */
export function BookingsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listMyBookings, []);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const allRows = data ?? [];
  const bookings = useMemo(() => filterBookings(allRows, tab, search), [allRows, tab, search]);

  const tabOptions = useMemo(
    () =>
      TABS.map((t) => ({
        value: t.id,
        label: `${t.label} ${filterBookings(allRows, t.id).length}`,
      })),
    [allRows]
  );

  const handleConfirmCancel = async (bookingId) => {
    setSubmitting(true);
    setCancelError('');
    try {
      await cancelBooking(bookingId);
      setTarget(null);
      reload();
    } catch (err) {
      setCancelError(err.message || 'Could not cancel booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-6">
        <div className="flex items-center justify-between gap-4">
          <PageTitle className="text-30">My bookings</PageTitle>
          <Button variant="ghost" size="sm" onClick={reload}>
            Refresh
          </Button>
        </div>
        {data && <BookingsSummary rows={allRows} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Filter bookings"
            options={tabOptions}
            value={tab}
            onChange={setTab}
          />
          <div className="w-full sm:w-64">
            <Input
              aria-label="Search bookings"
              placeholder="Search event or code…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {loading && !data && <BookingCardSkeleton />}
        {error && !data && <ErrorBanner message={error.message || 'Could not load bookings.'} onRetry={reload} />}
        {(!loading || data) && !error && bookings.length === 0 && (
          <EmptyState
            message={tab === 'all' && !search ? 'No bookings yet.' : 'No bookings match your filters.'}
            actionLabel={tab === 'all' && !search ? 'Browse events' : 'Reset filters'}
            onAction={() => {
              if (tab === 'all' && !search) navigate('/');
              else {
                setTab('all');
                setSearch('');
              }
            }}
          />
        )}
        {bookings.length > 0 && (
          <div className={loading ? 'space-y-4 opacity-60 transition-opacity' : 'space-y-4'}>
            {bookings.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                onRequestCancel={(item) => {
                  setCancelError('');
                  setTarget(item);
                }}
              />
            ))}
          </div>
        )}
      </div>
      <CancelBookingModal
        booking={target}
        submitting={submitting}
        error={cancelError}
        onClose={() => setTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </UserLayout>
  );
}

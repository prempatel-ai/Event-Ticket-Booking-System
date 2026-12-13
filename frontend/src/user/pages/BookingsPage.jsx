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

function BookingsFilterBar({ tab, setTab, search, setSearch, tabOptions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Segmented label="Filter bookings" options={tabOptions} value={tab} onChange={setTab} />
      <div className="w-full sm:w-64">
        <Input
          aria-label="Search bookings"
          placeholder="Search event or code…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
    </div>
  );
}

function BookingsList({ bookings, loading, hasData, error, tab, search, onRetry, onReset, onRequestCancel }) {
  if (loading && !hasData) return <BookingCardSkeleton />;
  if (error && !hasData) return <ErrorBanner message={error.message || 'Could not load bookings.'} onRetry={onRetry} />;
  if ((!loading || hasData) && !error && bookings.length === 0) {
    const empty = tab === 'all' && !search;
    return (
      <EmptyState
        message={empty ? 'No bookings yet.' : 'No bookings match your filters.'}
        actionLabel={empty ? 'Browse events' : 'Reset filters'}
        onAction={onReset}
      />
    );
  }
  return (
    <div className={loading ? 'space-y-4 opacity-60 transition-opacity' : 'space-y-4'}>
      {bookings.map((b) => <BookingCard key={b.id} booking={b} onRequestCancel={onRequestCancel} />)}
    </div>
  );
}

function useCancelDialog(reload) {
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const confirmCancel = async (bookingId) => {
    setSubmitting(true);
    setCancelError('');
    try { await cancelBooking(bookingId); setTarget(null); reload(); }
    catch (err) { setCancelError(err.message || 'Could not cancel booking.'); }
    finally { setSubmitting(false); }
  };

  return {
    target, submitting, cancelError,
    openCancel: (item) => { setCancelError(''); setTarget(item); },
    closeCancel: () => setTarget(null),
    confirmCancel,
  };
}

/** AirBookings protected user bookings list with summary stats, segmented tabs, search, and QR passes. */
export function BookingsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listMyBookings, []);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const cancel = useCancelDialog(reload);
  const allRows = useMemo(() => data ?? [], [data]);
  const bookings = useMemo(() => filterBookings(allRows, tab, search), [allRows, tab, search]);
  const tabOptions = useMemo(
    () => TABS.map((t) => ({ value: t.id, label: `${t.label} ${filterBookings(allRows, t.id).length}` })),
    [allRows]
  );

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-6">
        <div className="flex items-center justify-between gap-4">
          <PageTitle className="text-30">My bookings</PageTitle>
          <Button variant="ghost" size="sm" onClick={reload}>Refresh</Button>
        </div>
        {data && <BookingsSummary rows={allRows} />}
        <BookingsFilterBar tab={tab} setTab={setTab} search={search} setSearch={setSearch} tabOptions={tabOptions} />
        <BookingsList
          bookings={bookings} loading={loading} hasData={Boolean(data)} error={error}
          tab={tab} search={search} onRetry={reload} onRequestCancel={cancel.openCancel}
          onReset={() => (tab === 'all' && !search ? navigate('/') : (setTab('all'), setSearch('')))}
        />
      </div>
      <CancelBookingModal
        booking={cancel.target} submitting={cancel.submitting} error={cancel.cancelError}
        onClose={cancel.closeCancel} onConfirm={cancel.confirmCancel}
      />
    </UserLayout>
  );
}

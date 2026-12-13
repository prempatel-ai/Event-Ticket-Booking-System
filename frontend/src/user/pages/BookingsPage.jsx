import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '../../lib/useAsync.js';
import { Button, EmptyState, ErrorBanner, PageTitle } from '../../ui/index.js';
import { cancelBooking, listMyBookings } from '../api/userApi.js';
import { BookingCard } from '../components/BookingCard.jsx';
import { CancelBookingModal } from '../components/CancelBookingModal.jsx';
import { BookingCardSkeleton } from '../components/skeletons/BookingCardSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

function filterBookings(rows, tab) {
  if (tab === 'upcoming') return rows.filter((b) => b.status === 'confirmed' && b.canCancel);
  if (tab === 'past') return rows.filter((b) => b.status === 'confirmed' && !b.canCancel);
  if (tab === 'cancelled') return rows.filter((b) => b.status === 'cancelled');
  return rows;
}

/** AirBookings protected user bookings list with status tabs and cancellation. */
export function BookingsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listMyBookings, []);
  const [tab, setTab] = useState('all');
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const bookings = useMemo(() => filterBookings(data ?? [], tab), [data, tab]);

  const handleConfirmCancel = async (bookingId) => {
    setSubmitting(true);
    setCancelError('');
    try { await cancelBooking(bookingId); setTarget(null); reload(); } catch (err) { setCancelError(err.message || 'Could not cancel booking.'); } finally { setSubmitting(false); }
  };

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-5">
        <PageTitle className="text-30">My bookings</PageTitle>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>{t.label}</Button>
          ))}
        </div>
        {loading && <BookingCardSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load bookings.'} onRetry={reload} />}
        {!loading && !error && bookings.length === 0 && (
          <EmptyState message="No bookings yet." actionLabel="Browse events" onAction={() => navigate('/')} />
        )}
        {!loading && !error && bookings.length > 0 && (
          <div className="space-y-4">{bookings.map((b) => <BookingCard key={b.id} booking={b} onRequestCancel={(item) => { setCancelError(''); setTarget(item); }} />)}</div>
        )}
      </div>
      <CancelBookingModal booking={target} submitting={submitting} error={cancelError} onClose={() => setTarget(null)} onConfirm={handleConfirmCancel} />
    </UserLayout>
  );
}

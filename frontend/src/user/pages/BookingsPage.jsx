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
  { id: 'used', label: 'Used' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

function filterBookings(rows, tab) {
  if (tab === 'upcoming') return rows.filter((b) => b.status === 'confirmed' && !b.checkedInAt && b.canCancel);
  if (tab === 'used') return rows.filter((b) => Boolean(b.checkedInAt));
  if (tab === 'past') return rows.filter((b) => b.status === 'confirmed' && !b.checkedInAt && !b.canCancel);
  if (tab === 'cancelled') return rows.filter((b) => b.status === 'cancelled');
  return rows;
}

/** AirBookings protected user bookings list with status tabs, live refresh, and cancellation. */
export function BookingsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listMyBookings, []);
  const [tab, setTab] = useState('all');
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const allRows = data ?? [];
  const bookings = useMemo(() => filterBookings(allRows, tab), [allRows, tab]);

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
      <div className="mx-auto max-w-[1120px] space-y-5">
        <div className="flex items-center justify-between gap-4">
          <PageTitle className="text-30">My bookings</PageTitle>
          <Button variant="ghost" size="sm" onClick={reload}>
            Refresh
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const count = filterBookings(allRows, t.id).length;
            return (
              <Button
                key={t.id}
                variant={tab === t.id ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setTab(t.id)}
              >
                {t.label} ({count})
              </Button>
            );
          })}
        </div>
        {loading && !data && <BookingCardSkeleton />}
        {error && !data && <ErrorBanner message={error.message || 'Could not load bookings.'} onRetry={reload} />}
        {(!loading || data) && !error && bookings.length === 0 && (
          <EmptyState
            message={tab === 'all' ? 'No bookings yet.' : 'No bookings in this tab.'}
            actionLabel={tab === 'all' ? 'Browse events' : 'Show all'}
            onAction={() => (tab === 'all' ? navigate('/') : setTab('all'))}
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

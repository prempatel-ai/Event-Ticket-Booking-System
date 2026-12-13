import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '../../lib/useAsync.js';
import { EmptyState, ErrorBanner, PageTitle } from '../../ui/index.js';
import { cancelBooking, listMyBookings } from '../api/userApi.js';
import { BookingCard } from '../components/BookingCard.jsx';
import { CancelBookingModal } from '../components/CancelBookingModal.jsx';
import { BookingCardSkeleton } from '../components/skeletons/BookingCardSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

/** Protected user bookings list with real-time cancellation. */
export function BookingsPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(listMyBookings, []);
  const [target, setTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const bookings = data ?? [];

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
  const openCancel = (item) => { setCancelError(''); setTarget(item); };

  return (
    <UserLayout>
      <div className="space-y-5">
        <PageTitle>My bookings</PageTitle>
        {loading && <BookingCardSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load bookings.'} onRetry={reload} />}
        {!loading && !error && bookings.length === 0 && (
          <EmptyState message="No bookings yet." actionLabel="Browse events" onAction={() => navigate('/')} />
        )}
        {!loading && !error && bookings.length > 0 && (
          <div className="space-y-3">{bookings.map((b) => <BookingCard key={b.id} booking={b} onRequestCancel={openCancel} />)}</div>
        )}
      </div>
      <CancelBookingModal booking={target} submitting={submitting} error={cancelError} onClose={() => setTarget(null)} onConfirm={handleConfirmCancel} />
    </UserLayout>
  );
}

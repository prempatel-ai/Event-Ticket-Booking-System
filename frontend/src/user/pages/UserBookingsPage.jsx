import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, Muted, useToast } from '../../ui/index.js';
import { userApi } from '../api/userApi.js';
import { UserLayout } from '../layout/UserLayout.jsx';

const TABS = [
  { id: '', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_TONE = {
  upcoming: 'ok',
  cancelled: 'no',
};

/** User bookings list with status filter and cancellation matching UBookings.dc.html. */
export function UserBookingsPage() {
  const [status, setStatus] = useState('');
  const { showToast } = useToast();
  const { data: bookings, error, reload } = useAsync(() => userApi.bookings.list({ status }), [status]);
  const list = bookings || [];

  async function handleCancel(id) {
    await userApi.bookings.cancel(id);
    reload();
    showToast({ message: 'Booking cancelled' });
  }

  return (
    <UserLayout>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="m-0 text-24 font-semibold tracking-tight-04 text-ink">My Bookings</h1>
          <div className="inline-flex gap-1 rounded-10 bg-chip p-1">
            {TABS.map((t) => (
              <button
                key={t.id || 'all'}
                type="button"
                onClick={() => setStatus(t.id)}
                className={
                  status === t.id
                    ? 'min-h-9 cursor-pointer rounded-8 border-0 bg-surface px-4 text-14 font-semibold text-ink shadow-seg'
                    : 'min-h-9 cursor-pointer rounded-8 border-0 bg-transparent px-4 text-14 font-semibold text-muted'
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {error?.status === 401 ? (
          <Card className="flex items-center justify-between gap-4">
            <Muted>Sign in to view your bookings.</Muted>
            <Link to="/login" className="text-14 font-bold text-brand-ink no-underline">
              Sign in →
            </Link>
          </Card>
        ) : list.length === 0 ? (
          <Card>
            <Muted>No bookings found.</Muted>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((b) => (
              <article
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-12 border border-solid border-line bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <b className="text-16 text-ink">{b.eventName}</b>
                    <Badge tone={STATUS_TONE[b.status] || 'ps'}>
                      {b.status === 'upcoming' ? 'Confirmed' : 'Cancelled'}
                    </Badge>
                  </div>
                  <Muted size={13} className="mt-1">
                    {b.venue} · {b.dateLabel}
                  </Muted>
                  <div className="mt-1.5 text-13 font-medium text-ink-2">
                    Ref: <span className="font-mono">{b.reference}</span> · {b.quantity} ticket
                    {b.quantity > 1 ? 's' : ''}
                    {b.seats?.length ? ` (${b.seats.join(', ')})` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <b className="text-18 text-ink">{formatPrice(b.total)}</b>
                  {b.status === 'upcoming' && (
                    <Button variant="ghost" onClick={() => handleCancel(b.id)}>
                      Cancel booking
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}

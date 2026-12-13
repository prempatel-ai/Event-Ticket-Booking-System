import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice, initials } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Avatar, Badge, Button, Card, EmptyState, PageTitle, SectionTitle, Select } from '../../ui/index.js';
import { listEvents, listMyBookings } from '../api/userApi.js';
import { readStoredCity, writeStoredCity } from '../layout/cityStorage.js';
import { UserLayout } from '../layout/UserLayout.jsx';
import { useWishlist } from '../model/useWishlist.js';

function StatsRow({ bookings, wishlistCount, onOpenBookings, onOpenWishlist }) {
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const upcomingCount = confirmed.filter((b) => b.canCancel).length;
  const totalTickets = confirmed.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);

  const cards = [
    { label: 'Upcoming bookings', value: String(upcomingCount), sub: `${bookings.length} total bookings`, onClick: onOpenBookings },
    { label: 'Tickets booked', value: String(totalTickets), sub: `${formatPrice(totalSpent)} spent`, onClick: onOpenBookings },
    { label: 'Saved wishlist', value: String(wishlistCount), sub: 'View saved events', onClick: onOpenWishlist },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <Card key={c.label} className="p-5 rounded-16 space-y-1">
          <div className="text-12 font-semibold uppercase tracking-wider text-muted">{c.label}</div>
          <div className="text-28 font-bold text-ink tabular-nums">{c.value}</div>
          <Button variant="plain" size="sm" onClick={c.onClick} className="px-0 min-h-0 h-auto text-13 font-semibold text-brand">
            {c.sub}
          </Button>
        </Card>
      ))}
    </div>
  );
}

function RecentBookingsCard({ bookings, loading, onBrowse, onOpenAll, onOpenOne }) {
  const now = useNow();
  const recent = bookings.slice(0, 3);

  return (
    <Card className="p-6 rounded-16 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle>Recent bookings</SectionTitle>
        <Button variant="plain" size="sm" onClick={onOpenAll} className="text-13 font-semibold text-brand">View all</Button>
      </div>
      {loading && <p className="m-0 text-14 text-muted">Loading bookings…</p>}
      {!loading && recent.length === 0 && (
        <EmptyState message="You haven’t booked any events yet." actionLabel="Browse events" onAction={onBrowse} />
      )}
      {!loading && recent.map((b) => {
        const { day, time } = formatEventDate(b.event.startsAt, now);
        return (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-15 font-semibold text-ink truncate">{b.event.name}</span>
                <Badge tone={b.status === 'cancelled' ? 'no' : 'ok'}>{b.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}</Badge>
              </div>
              <p className="m-0 mt-0.5 text-13 text-muted tabular-nums">{day}, {time} · {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'} · {b.reference}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onOpenOne(b.id)}>View ticket</Button>
          </div>
        );
      })}
    </Card>
  );
}

function AccountDetailsCard({ user, isAdmin, cities, city, onCityChange }) {
  const cityOptions = [{ value: '', label: 'All cities' }, ...cities.map((c) => ({ value: c, label: c }))];

  return (
    <Card className="p-6 rounded-16 space-y-4">
      <SectionTitle>Account &amp; preferences</SectionTitle>
      <div className="space-y-3 text-14">
        <div className="flex justify-between gap-2"><span className="text-muted">Name</span><span className="font-semibold text-ink truncate">{user?.name || '—'}</span></div>
        <div className="flex justify-between gap-2"><span className="text-muted">Email</span><span className="font-semibold text-ink truncate">{user?.email || '—'}</span></div>
        <div className="flex justify-between gap-2"><span className="text-muted">Role</span><span className="font-semibold text-ink">{isAdmin ? 'Admin' : 'Member'}</span></div>
      </div>
      <div className="border-t border-line pt-4 space-y-2">
        <label htmlFor="profile-city" className="block text-13 font-semibold text-ink">Preferred city</label>
        <Select id="profile-city" value={city} onChange={(e) => onCityChange(e.target.value)} options={cityOptions} />
        <p className="m-0 text-12 text-muted">Used as your default city when browsing events.</p>
      </div>
    </Card>
  );
}

/** Protected user profile page with real booking stats, recent tickets, wishlist, and city preference. */
export function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const [city, setCity] = useState(() => readStoredCity());
  const { data: bookingsData, loading } = useAsync(listMyBookings, []);
  const { data: eventsData } = useAsync(() => listEvents(), []);

  const bookings = useMemo(() => bookingsData ?? [], [bookingsData]);
  const cities = useMemo(() => [...new Set((eventsData ?? []).map((e) => e.city).filter(Boolean))].sort(), [eventsData]);
  const onCityChange = (next) => { setCity(next); writeStoredCity(next); };

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-6">
        <PageTitle className="text-30">Profile</PageTitle>
        <Card className="p-6 rounded-16 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar initials={initials(user?.name || user?.email || 'U')} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2"><h2 className="m-0 text-22 font-semibold text-ink truncate">{user?.name || 'Member'}</h2><Badge tone={isAdmin ? 'ok' : 'ps'}>{isAdmin ? 'Admin' : 'Member'}</Badge></div>
              <p className="m-0 mt-0.5 text-14 text-muted truncate">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && <Button variant="ghost" size="sm" onClick={() => navigate('/admin')}>Admin panel</Button>}
            <Button variant="ghost" size="sm" icon="logOut" onClick={() => { logout(); navigate('/', { replace: true }); }}>Log out</Button>
          </div>
        </Card>
        <StatsRow bookings={bookings} wishlistCount={wishlistCount} onOpenBookings={() => navigate('/bookings')} onOpenWishlist={() => navigate('/wishlist')} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          <div className="lg:col-span-2"><RecentBookingsCard bookings={bookings} loading={loading} onBrowse={() => navigate('/')} onOpenAll={() => navigate('/bookings')} onOpenOne={(id) => navigate(`/bookings/${id}`)} /></div>
          <AccountDetailsCard user={user} isAdmin={isAdmin} cities={cities} city={city} onCityChange={onCityChange} />
        </div>
      </div>
    </UserLayout>
  );
}

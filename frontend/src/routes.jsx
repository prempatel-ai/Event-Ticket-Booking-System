import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ADMIN_NAV } from './admin/adminNav.js';
import { AdminLayout } from './admin/layout/AdminLayout.jsx';
import { ActivityPage } from './admin/pages/ActivityPage.jsx';
import { AdminHelpPage } from './admin/pages/AdminHelpPage.jsx';
import { AdminProfilePage } from './admin/pages/AdminProfilePage.jsx';
import { AdminSettingsPage } from './admin/pages/AdminSettingsPage.jsx';
import { BookingsPage as AdminBookingsPage } from './admin/pages/BookingsPage.jsx';
import { CheckInPage } from './admin/pages/CheckInPage.jsx';
import { EventsPage } from './admin/pages/EventsPage.jsx';
import { NewEventPage } from './admin/pages/NewEventPage.jsx';
import { NotFoundPage } from './admin/pages/NotFoundPage.jsx';
import { OverviewPage } from './admin/pages/OverviewPage.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import { RequireAdmin } from './auth/RequireAdmin.jsx';
import { RequireAuth } from './auth/RequireAuth.jsx';
import { ClockProvider, resolveNowFromSearch } from './lib/clock.js';
import { ToastProvider } from './ui/index.js';
import { AuthPage } from './user/pages/AuthPage.jsx';
import { BookingConfirmedPage } from './user/pages/BookingConfirmedPage.jsx';
import { BookingsPage } from './user/pages/BookingsPage.jsx';
import { CheckoutPage } from './user/pages/CheckoutPage.jsx';
import { EventPage } from './user/pages/EventPage.jsx';
import { HomePage } from './user/pages/HomePage.jsx';
import { ProfilePage } from './user/pages/ProfilePage.jsx';
import { WishlistPage } from './user/pages/WishlistPage.jsx';

const PAGES = {
  overview: OverviewPage,
  events: EventsPage,
  bookings: AdminBookingsPage,
  'check-in': CheckInPage,
  activity: ActivityPage,
};

const EXTRA_CRUMBS = {
  '/admin/events/new': 'New event',
  '/admin/profile': 'Profile',
  '/admin/settings': 'Settings',
  '/admin/help': 'Help center',
};

function AdminShellRoute({ navCounts }) {
  const { pathname } = useLocation();
  const navMatch = ADMIN_NAV.find((item) => item.path === pathname);
  const crumb = navMatch?.crumb || EXTRA_CRUMBS[pathname] || 'Overview';
  useEffect(() => {
    document.title = `EventHub Admin · ${crumb}`;
  }, [crumb]);
  return (
    <RequireAdmin>
      <AdminLayout crumb={crumb} navCounts={navCounts}>
        <Outlet />
      </AdminLayout>
    </RequireAdmin>
  );
}

/** Application route table wiring public user pages, protected booking routes, and admin console. */
export function AppRoutes() {
  const { search } = useLocation();
  const isParity =
    import.meta.env.MODE !== 'production' && new URLSearchParams(search).get('parity') === '1';
  const navCounts = isParity ? { events: 12 } : undefined;

  return (
    <ClockProvider now={resolveNowFromSearch(search)}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/events/:id" element={<EventPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/checkout/:id" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
            <Route path="/bookings" element={<RequireAuth><BookingsPage /></RequireAuth>} />
            <Route path="/bookings/:id" element={<RequireAuth><BookingConfirmedPage /></RequireAuth>} />
            <Route path="/wishlist" element={<RequireAuth><WishlistPage /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            <Route element={<AdminShellRoute navCounts={navCounts} />}>
              {ADMIN_NAV.map((item) => {
                const Page = PAGES[item.id];
                return <Route key={item.id} path={item.path} element={<Page />} />;
              })}
              <Route path="/admin/events/new" element={<NewEventPage />} />
              <Route path="/admin/profile" element={<AdminProfilePage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
              <Route path="/admin/help" element={<AdminHelpPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </ClockProvider>
  );
}

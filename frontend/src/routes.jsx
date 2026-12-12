import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ADMIN_NAV } from './admin/adminNav.js';
import { AdminLayout } from './admin/layout/AdminLayout.jsx';
import { ActivityPage } from './admin/pages/ActivityPage.jsx';
import { BookingsPage } from './admin/pages/BookingsPage.jsx';
import { CheckInPage } from './admin/pages/CheckInPage.jsx';
import { EventsPage } from './admin/pages/EventsPage.jsx';
import { NewEventPage } from './admin/pages/NewEventPage.jsx';
import { NotFoundPage } from './admin/pages/NotFoundPage.jsx';
import { OverviewPage } from './admin/pages/OverviewPage.jsx';
import { ClockProvider, resolveNowFromSearch } from './lib/clock.js';
import { ToastProvider } from './ui/index.js';
import { AuthPage } from './user/pages/AuthPage.jsx';
import { MovieSeatsPage } from './user/pages/MovieSeatsPage.jsx';
import { UserBookingsPage } from './user/pages/UserBookingsPage.jsx';
import { UserEventsPage } from './user/pages/UserEventsPage.jsx';
import { UserProfilePage } from './user/pages/UserProfilePage.jsx';

const PAGES = {
  overview: OverviewPage,
  events: EventsPage,
  bookings: BookingsPage,
  'check-in': CheckInPage,
};

const wrap = (crumb, navCounts, el) => (
  <AdminLayout crumb={crumb} navCounts={navCounts}>
    {el}
  </AdminLayout>
);

/** Application route table wiring admin pages inside AdminLayout. */
export function AppRoutes() {
  const { search } = useLocation();
  const isParity =
    import.meta.env.MODE !== 'production' && new URLSearchParams(search).get('parity') === '1';
  const navCounts = isParity ? { events: 12 } : undefined;
  return (
    <ClockProvider now={resolveNowFromSearch(search)}>
      <Routes>
        <Route
          path="/login"
          element={
            <ToastProvider>
              <AuthPage mode="login" />
            </ToastProvider>
          }
        />
        <Route
          path="/register"
          element={
            <ToastProvider>
              <AuthPage mode="register" />
            </ToastProvider>
          }
        />
        <Route
          path="/"
          element={
            <ToastProvider>
              <UserEventsPage />
            </ToastProvider>
          }
        />
        <Route
          path="/events/:id/seats"
          element={
            <ToastProvider>
              <MovieSeatsPage />
            </ToastProvider>
          }
        />
        <Route
          path="/bookings"
          element={
            <ToastProvider>
              <UserBookingsPage />
            </ToastProvider>
          }
        />
        <Route
          path="/profile"
          element={
            <ToastProvider>
              <UserProfilePage />
            </ToastProvider>
          }
        />
        {ADMIN_NAV.map((item) => {
          const Page = PAGES[item.id];
          return (
            <Route key={item.id} path={item.path} element={wrap(item.crumb, navCounts, <Page />)} />
          );
        })}
        <Route path="/admin/events/new" element={wrap('New event', navCounts, <NewEventPage />)} />
        <Route path="/admin/activity" element={wrap('Activity', navCounts, <ActivityPage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ClockProvider>
  );
}

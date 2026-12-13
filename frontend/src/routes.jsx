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
        <Route path="/" element={<Navigate to="/admin" replace />} />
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

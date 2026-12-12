import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ADMIN_NAV } from './admin/adminNav.js';
import { AdminLayout } from './admin/layout/AdminLayout.jsx';
import { BookingsPage } from './admin/pages/BookingsPage.jsx';
import { CheckInPage } from './admin/pages/CheckInPage.jsx';
import { EventsPage } from './admin/pages/EventsPage.jsx';
import { NotFoundPage } from './admin/pages/NotFoundPage.jsx';
import { OverviewPage } from './admin/pages/OverviewPage.jsx';

const PAGES = {
  overview: OverviewPage,
  events: EventsPage,
  bookings: BookingsPage,
  'check-in': CheckInPage,
};

/** Application route table wiring admin pages inside AdminLayout. */
export function AppRoutes() {
  const { search } = useLocation();
  const isParity =
    import.meta.env.MODE !== 'production' && new URLSearchParams(search).get('parity') === '1';
  const navCounts = isParity ? { events: 12 } : undefined;
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />
      {ADMIN_NAV.map((item) => {
        const Page = PAGES[item.id];
        return (
          <Route
            key={item.id}
            path={item.path}
            element={
              <AdminLayout crumb={item.crumb} navCounts={navCounts}>
                <Page />
              </AdminLayout>
            }
          />
        );
      })}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

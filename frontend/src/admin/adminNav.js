/** Single source of truth for admin navigation items, labels, icons, and breadcrumbs. */
export const ADMIN_NAV = [
  {
    id: 'overview',
    path: '/admin',
    icon: 'grid',
    label: 'Overview',
    mobileLabel: 'Overview',
    crumb: 'Overview',
  },
  {
    id: 'events',
    path: '/admin/events',
    icon: 'calendar',
    label: 'Events',
    mobileLabel: 'Events',
    crumb: 'Events',
  },
  {
    id: 'bookings',
    path: '/admin/bookings',
    icon: 'receipt',
    label: 'Bookings',
    mobileLabel: 'Bookings',
    crumb: 'Bookings',
  },
  {
    id: 'check-in',
    path: '/admin/check-in',
    icon: 'scan',
    label: 'Gate check-in',
    mobileLabel: 'Check-in',
    crumb: 'Gate check-in',
  },
  {
    id: 'activity',
    path: '/admin/activity',
    icon: 'bolt',
    label: 'Activity',
    mobileLabel: 'Activity',
    crumb: 'Activity',
  },
];

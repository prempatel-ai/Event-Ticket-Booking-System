import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { AdminLayout } from './AdminLayout.jsx';
import { MobileHeader } from './MobileHeader.jsx';
import { MobileTabBar } from './MobileTabBar.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

describe('Admin shell layout', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('sidebar renders workspace card, nav, and footer text and marks current route', () => {
    render(
      <MemoryRouter initialEntries={['/admin/events']}>
        <Sidebar navCounts={{ events: 12 }} />
      </MemoryRouter>
    );
    expect(screen.getByText('Event operations')).toHaveTextContent(/^Event operations$/);
    expect(screen.queryByText(/●/)).not.toBeInTheDocument();
    expect(screen.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByText(/Workspace settings/)).toBeInTheDocument();
    expect(screen.getByText(/Help and shortcuts/)).toBeInTheDocument();

    const eventsLink = screen.getByRole('link', { name: /Events/i });
    expect(eventsLink).toHaveAttribute('aria-current', 'page');
    expect(within(eventsLink).getByText('12')).toBeInTheDocument();
  });

  test('topbar renders sidebar trigger, search bar, notifications button, and avatar', () => {
    render(
      <MemoryRouter>
        <Topbar />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Search events' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.getByText('AD')).toBeInTheDocument();
    expect(screen.queryByText(/Sample data/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/EventHub ›/i)).not.toBeInTheDocument();
  });

  test('mobile header has notifications button and avatar', () => {
    render(
      <MemoryRouter>
        <MobileHeader />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.getByText('AD')).toBeInTheDocument();
  });

  test('mobile tab bar has five tabs with mobile labels and marks current route', () => {
    render(
      <MemoryRouter initialEntries={['/admin/check-in']}>
        <MobileTabBar />
      </MemoryRouter>
    );
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((el) => el.textContent)).toEqual([
      'Overview',
      'Events',
      'Bookings',
      'Check-in',
      'Activity',
    ]);
    expect(within(nav).getByRole('link', { name: 'Check-in' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('layout renders both shells via CSS visibility classes and skip link targets main', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminLayout crumb="Overview">
          <div>Content</div>
        </AdminLayout>
      </MemoryRouter>
    );
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(document.querySelector('aside').className).toContain('hidden');
    expect(document.querySelector('aside').className).toContain('md:flex');
    expect(screen.getByRole('navigation', { name: 'Primary' }).className).toContain('md:hidden');
  });

  test('desktop layout shows crumb as h1 and portals PageHeader actions into topbar', () => {
    window.matchMedia = vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    render(
      <MemoryRouter initialEntries={['/admin/bookings']}>
        <AdminLayout crumb="Bookings">
          <PageHeader title="Bookings" actions={<button type="button">Export CSV</button>} />
          <div>Content</div>
        </AdminLayout>
      </MemoryRouter>
    );
    const headings = screen.getAllByRole('heading', { level: 1, name: 'Bookings' });
    expect(headings).toHaveLength(1);
    const header = headings[0].closest('header');
    expect(header).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
  });
});

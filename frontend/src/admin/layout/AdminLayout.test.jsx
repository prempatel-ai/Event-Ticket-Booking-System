import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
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

  test('topbar breadcrumb uses route crumb and shows Sample data only in mock mode', () => {
    vi.stubEnv('VITE_API_MODE', 'mock');
    const { rerender } = render(<Topbar crumb="Bookings" />);
    expect(screen.getByText('EventHub').parentElement).toHaveTextContent('EventHub › Bookings');
    expect(screen.getByText(/Sample data/)).toHaveTextContent(/^Sample data$/);
    expect(screen.queryByText(/●/)).not.toBeInTheDocument();

    vi.stubEnv('VITE_API_MODE', 'live');
    rerender(<Topbar crumb="Bookings" />);
    expect(screen.queryByText(/Sample data/)).not.toBeInTheDocument();
  });

  test('mobile header has notifications button and avatar', () => {
    render(<MobileHeader />);
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.getByText('AD')).toBeInTheDocument();
  });

  test('mobile tab bar has four tabs with mobile labels and marks current route', () => {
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
});

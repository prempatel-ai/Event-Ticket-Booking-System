import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { adminApi } from '../../api/index.js';
import { ClockProvider } from '../../lib/clock.js';
import { ToastProvider } from '../../ui/index.js';
import { ActivityPage } from './ActivityPage.jsx';
import { NewEventPage } from './NewEventPage.jsx';
import { OverviewPage } from './OverviewPage.jsx';

const FIXED_NOW = new Date('2026-12-12T17:00:00Z');

function mockViewport(isDesktop) {
  window.matchMedia = vi.fn(() => ({
    matches: isDesktop,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function renderOverview(isDesktop = true) {
  mockViewport(isDesktop);
  return render(
    <ClockProvider now={FIXED_NOW}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/admin" element={<OverviewPage />} />
            <Route path="/admin/events/new" element={<NewEventPage />} />
            <Route path="/admin/activity" element={<ActivityPage />} />
            <Route path="/admin/check-in" element={<div>Check-in page</div>} />
            <Route path="/admin/events" element={<div>Events route</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </ClockProvider>
  );
}

describe('OverviewPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders four stat cards, chart, happening now, and activity summary with design numbers', async () => {
    renderOverview(true);
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
    expect(screen.queryByText(/Good events, sold out/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Seats, bookings and the gate/i)).not.toBeInTheDocument();
    expect(screen.getByText('1,840')).toBeInTheDocument();
    expect(screen.getByText('77% of 2,400')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Bookings rose from 40 on Monday to 110 on Sunday' })
    ).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Date range' })).toBeInTheDocument();
    expect(screen.getByText('842')).toBeInTheDocument();
    expect(screen.getByText('38/min')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open gate check-in' })).toHaveAttribute(
      'href',
      '/admin/check-in'
    );
    expect(screen.getByRole('link', { name: '+ New event' })).toHaveAttribute(
      'href',
      '/admin/events/new'
    );
  });

  test('activity tabs filter rows by type and keep group headings', async () => {
    const user = userEvent.setup();
    renderOverview(true);
    await screen.findByText('Asha Kapoor');

    const activityGroup = screen.getByRole('radiogroup', { name: 'Filter activity' });
    await user.click(within(activityGroup).getByRole('radio', { name: 'Cancellations' }));
    expect(screen.getByText('Ravi Menon')).toBeInTheDocument();
    expect(screen.queryByText('Asha Kapoor')).not.toBeInTheDocument();
    expect(
      within(activityGroup.closest('div').parentElement).getByText('Today')
    ).toBeInTheDocument();
  });

  test('view full log links to /admin/activity placeholder', async () => {
    const user = userEvent.setup();
    renderOverview(true);
    const link = await screen.findByRole('link', { name: 'View full log' });
    await user.click(link);
    expect(screen.getByRole('heading', { level: 1, name: 'Activity' })).toBeInTheDocument();
    expect(
      screen.getByText('The full activity log arrives when the panel is connected to the backend.')
    ).toBeInTheDocument();
  });

  test('mobile layout renders only below 768 and shows Needs attention items', async () => {
    renderOverview(false);
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
    expect(screen.queryByText('Good events, sold out.')).not.toBeInTheDocument();
    expect(screen.getByText('Needs attention')).toBeInTheDocument();
    expect(screen.getAllByText('No seats left · add seats?').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('40 of 900 seats left · started')).toBeInTheDocument();
  });

  test('shows inline loading state and error banner with retry', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(adminApi, 'overview').mockRejectedValueOnce(new Error('Network down'));
    renderOverview(true);

    expect(screen.getByRole('status')).toHaveTextContent('Loading overview…');
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load overview.");
    spy.mockRestore();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1,840')).toBeInTheDocument();
  });
});

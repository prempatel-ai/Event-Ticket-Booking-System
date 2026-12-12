import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ToastProvider } from '../../ui/index.js';
import { BookingsPage } from './BookingsPage.jsx';

function mockViewport(isDesktop) {
  window.matchMedia = vi.fn(() => ({
    matches: isDesktop,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function renderBookings(isDesktop = true) {
  mockViewport(isDesktop);
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BookingsPage />
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('BookingsPage', () => {
  afterEach(() => vi.restoreAllMocks());

  test('renders stats, bookings table, details panel without QR code, and row selection', async () => {
    const user = userEvent.setup();
    renderBookings(true);
    expect(await screen.findByText('Confirmed tickets')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Bookings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
    expect(screen.queryByText(/Every booking, its price at purchase/i)).not.toBeInTheDocument();
    expect(screen.getByText('1,840')).toBeInTheDocument();
    const details = screen.getByRole('complementary', { name: 'Booking details' });
    expect(within(details).getByText('EVT-8F3K2A')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /QR/i })).not.toBeInTheDocument();

    await user.click(screen.getByText('EVT-7TQ4LC'));
    expect(within(details).getByText('EVT-7TQ4LC')).toBeInTheDocument();
    expect(within(details).getByText('Dev Patel')).toBeInTheDocument();
  });

  test('filters by status tab and copies reference with toast', async () => {
    const user = userEvent.setup();
    const copySpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderBookings(true);
    await screen.findByText('Confirmed tickets');
    await user.click(screen.getByRole('radio', { name: /Cancelled/i }));
    expect(await within(screen.getByRole('table')).findByText('EVT-2M9QXD')).toBeInTheDocument();
    expect(screen.queryByText('EVT-8F3K2A')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Copy reference' }));
    expect(copySpy).toHaveBeenCalledWith('EVT-2M9QXD');
    expect(screen.getByRole('status')).toHaveTextContent('Reference copied');
  });
});

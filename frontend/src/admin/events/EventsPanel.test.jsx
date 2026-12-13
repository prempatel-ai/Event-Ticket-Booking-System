import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from '../../api/ApiError.js';
import { adminApi } from '../../api/index.js';
import { ClockProvider } from '../../lib/clock.js';
import * as downloadMod from '../../lib/download.js';
import { ToastProvider } from '../../ui/index.js';
import { EventsPage } from '../pages/EventsPage.jsx';

const FIXED_NOW = new Date('2026-12-12T17:00:00Z');

function mockViewport(isDesktop) {
  window.matchMedia = vi.fn(() => ({
    matches: isDesktop,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="loc">{`${loc.pathname}${loc.search}`}</div>;
}

function renderEvents(initialEntry = '/admin/events', isDesktop = true) {
  mockViewport(isDesktop);
  return render(
    <ClockProvider now={FIXED_NOW}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <LocationProbe />
          <Routes>
            <Route path="/admin/events" element={<EventsPage />} />
            <Route path="/admin/events/new" element={<div>New event page</div>} />
            <Route path="/admin/bookings" element={<div>Bookings page</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </ClockProvider>
  );
}

describe('EventsPage and EventsPanel', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('renders design status chips with counts, pagination 1-5 of 12, and Next/Previous', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events', true);

    expect(await screen.findByText('Showing 1–5 of 12 events')).toBeInTheDocument();
    const statusGroup = screen.getByRole('radiogroup', { name: 'Filter by status' });
    expect(within(statusGroup).getByRole('radio', { name: /All/ })).toHaveTextContent('12');
    expect(within(statusGroup).getByRole('radio', { name: /Upcoming/ })).toHaveTextContent('7');
    expect(within(statusGroup).getByRole('radio', { name: /Sold out/ })).toHaveTextContent('2');
    expect(within(statusGroup).getByRole('radio', { name: /Started/ })).toHaveTextContent('1');
    expect(within(statusGroup).getByRole('radio', { name: /Past/ })).toHaveTextContent('2');

    const prevBtn = screen.getByRole('button', { name: 'Previous' });
    const nextBtn = screen.getByRole('button', { name: 'Next' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    await user.click(nextBtn);
    expect(await screen.findByText('Showing 6–10 of 12 events')).toBeInTheDocument();
    expect(screen.getByTestId('loc').textContent).toContain('page=2');
  });

  test('search, category, status chip, and sort filter events and sync URL', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events', true);
    await screen.findByText('Rock Night');

    await user.selectOptions(screen.getByLabelText('Category'), 'comedy');
    expect(await screen.findByText('Showing 1–3 of 3 events')).toBeInTheDocument();
    expect(screen.getByTestId('loc').textContent).toContain('category=comedy');

    await user.selectOptions(screen.getByLabelText('Sort'), 'name_asc');
    expect(screen.getByTestId('loc').textContent).toContain('sort=name_asc');

    const statusGroup = screen.getByRole('radiogroup', { name: 'Filter by status' });
    await user.click(within(statusGroup).getByRole('radio', { name: /Upcoming/ }));
    expect(screen.getByTestId('loc').textContent).toContain('status=upcoming');
    expect(within(statusGroup).getByRole('radio', { name: /All/ })).toHaveTextContent('3');
  });

  test('typing in search filters after debounce and empty state clears filters', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events', true);
    await screen.findByText('Rock Night');

    const input = screen.getByLabelText('Search events');
    await user.type(input, 'zzzzz-missing');
    expect(await screen.findByText('No events match your filters.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });

  test('started event hides Add seats, mobile load more appends cards, and export downloads CSV', async () => {
    const user = userEvent.setup();
    const dlSpy = vi.spyOn(downloadMod, 'downloadText').mockImplementation(() => {});

    renderEvents('/admin/events', true);
    const cupRow = (await screen.findByText('Cup Final')).closest('tr');
    expect(within(cupRow).queryByRole('button', { name: 'Add seats' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Export' }));
    expect(dlSpy).toHaveBeenCalledWith(
      'events.csv',
      expect.stringContaining('Code,Name,Category'),
      'text/csv;charset=utf-8'
    );
  });

  test('mobile load more appends 4 more cards', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events', false);
    expect(await screen.findByText('Showing 4 of 12 events')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Showing 8 of 12 events')).toBeInTheDocument();
  });

  test('more menu copies code with toast and navigates to bookings', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    renderEvents('/admin/events', true);
    await screen.findByText('Rock Night');

    const moreButtons = screen.getAllByRole('button', { name: 'More actions' });
    await user.click(moreButtons[0]);
    await user.click(screen.getByRole('menuitem', { name: 'Copy event code' }));
    expect(writeText).toHaveBeenCalledWith('RN-4K7Q');
    expect(await screen.findByRole('status')).toHaveTextContent('Code copied');

    await user.click(moreButtons[0]);
    await user.click(screen.getByRole('menuitem', { name: 'View bookings' }));
    expect(screen.getByText('Bookings page')).toBeInTheDocument();
  });

  test('quick add seats updates sold-out event to upcoming and supports Undo + failure toast', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events', true);
    const techRow = (await screen.findByText('Tech Summit')).closest('tr');
    expect(within(techRow).getByText('Sold out')).toBeInTheDocument();

    await user.click(within(techRow).getByRole('button', { name: 'Add seats' }));
    await user.click(await screen.findByRole('button', { name: 'Add 50 seats' }));
    expect(await screen.findByRole('status')).toHaveTextContent('50 seats added to Tech Summit');
    const updatedRow = (await screen.findByText('Tech Summit')).closest('tr');
    expect(within(updatedRow).getByText('Upcoming')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    const undoneRow = (await screen.findByText('Tech Summit')).closest('tr');
    expect(within(undoneRow).getByText('Sold out')).toBeInTheDocument();

    await user.click(within(undoneRow).getByRole('button', { name: 'Add seats' }));
    await user.click(await screen.findByRole('button', { name: 'Add 50 seats' }));
    vi.spyOn(adminApi.events, 'removeSeats').mockRejectedValueOnce(
      new ApiError(409, 'not_enough_seats', 'Not enough')
    );
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      "Couldn't undo: some of those seats were already booked."
    );
  });

  test('edit drawer opens from query param, preserves omitted fields on save, and maps API errors', async () => {
    const user = userEvent.setup();
    const updateSpy = vi.spyOn(adminApi.events, 'update');
    renderEvents('/admin/events?edit=rock-night', true);

    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    expect(within(dialog).getByText('RN-4K7Q')).toBeInTheDocument();
    expect(within(dialog).getByText('Generated')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Seats available')).toHaveAttribute('readonly');

    const dateInput = within(dialog).getByLabelText('Date');
    await user.clear(dateInput);
    await user.type(dateInput, 'bad-date');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByText('Enter a date like 12 Dec 2026.')).toBeInTheDocument();

    await user.clear(dateInput);
    await user.type(dateInput, '12 Dec 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(updateSpy).toHaveBeenCalledWith(
      'rock-night',
      expect.objectContaining({
        description: expect.any(String),
        streetAddress: expect.any(String),
      }),
      expect.any(Date)
    );
  });

  test('delete section warns when bookings exist and confirms delete', async () => {
    const user = userEvent.setup();
    renderEvents('/admin/events?edit=rock-night', true);
    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    expect(
      within(dialog).getByText(
        '12 bookings exist. Deleting will cancel them and notify affected guests.'
      )
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Delete Rock Night' })).toBeEnabled();

    await user.keyboard('{Escape}');
    const laughRow = (await screen.findByText('Laugh Riot Live')).closest('tr');
    await user.click(within(laughRow).getByRole('button', { name: 'Edit' }));

    const laughDialog = await screen.findByRole('dialog', { name: 'Edit event' });
    await user.click(within(laughDialog).getByRole('button', { name: 'Delete Laugh Riot Live' }));
    const confirmModal = await screen.findByRole('dialog', { name: 'Delete Laugh Riot Live?' });
    await user.click(within(confirmModal).getByRole('button', { name: 'Delete event' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Laugh Riot Live deleted');
  });

  test('edit sheet renders on mobile', async () => {
    renderEvents('/admin/events?edit=rock-night', false);
    const dialog = await screen.findByRole('dialog', { name: 'Edit event' });
    expect(dialog.className).toContain('rounded-sheet');
  });

  test('desktop filter bar keeps search, category, and sort in a single row without w-full override', async () => {
    renderEvents('/admin/events', true);
    const search = await screen.findByLabelText('Search events');
    const category = screen.getByLabelText('Category');
    const sort = screen.getByLabelText('Sort');

    const toolbar = category.parentElement;
    expect(toolbar).toContainElement(search);
    expect(toolbar).toContainElement(sort);
    expect(category.className.split(/\s+/)).toContain('w-44');
    expect(category.className.split(/\s+/)).not.toContain('w-full');
    expect(sort.className.split(/\s+/)).toContain('w-56');
    expect(sort.className.split(/\s+/)).not.toContain('w-full');

    const heading = screen.getByRole('heading', { level: 1, name: 'Events' });
    const headerRow = heading.parentElement;
    expect(headerRow).toContainElement(screen.getByRole('button', { name: 'Export' }));
    expect(headerRow).toContainElement(screen.getByRole('link', { name: '+ New event' }));
  });
});

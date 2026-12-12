import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import { ToastProvider } from '../../ui/index.js';
import { resetUserStore } from '../api/userApi.js';
import { UserEventsPage } from './UserEventsPage.jsx';

function renderEvents() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<UserEventsPage />} />
          <Route path="/events/:id/seats" element={<div>Seat Selection Page</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('UserEventsPage and BookDialog', () => {
  beforeEach(() => {
    resetUserStore();
  });

  test('renders featured hero, event cards, and filters by category and hide sold out', async () => {
    const user = userEvent.setup();
    renderEvents();

    expect(await screen.findByRole('heading', { name: 'Neon Harbor' })).toBeInTheDocument();
    expect(screen.getAllByText('Laugh Riot Live').length).toBeGreaterThan(0);
    expect(screen.getByText('Tech Summit')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Comedy' }));
    expect(await screen.findByText('Rohan Joshi: Live')).toBeInTheDocument();
    expect(screen.queryByText('Neon Harbor')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All events' }));
    expect(await screen.findByText('Tech Summit')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Hide sold out'));
    expect(screen.queryByText('Tech Summit')).not.toBeInTheDocument();
  });

  test('opens BookDialog, adjusts quantity, and confirms booking', async () => {
    const user = userEvent.setup();
    renderEvents();

    const card = (await screen.findByText('Hamlet Reimagined')).closest('article');
    await user.click(within(card).getByRole('button', { name: 'Book' }));

    const dialog = await screen.findByRole('dialog', { name: 'Book tickets' });
    expect(within(dialog).getByText('₹1,300')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'More' }));
    expect(within(dialog).getByText('₹1,950')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Confirm booking/i }));
    await user.click(await screen.findByRole('button', { name: /Pay ₹1,950/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Booked 3 tickets for Hamlet Reimagined'
    );
  });

  test('navigates to seat selection for movie events', async () => {
    const user = userEvent.setup();
    renderEvents();

    const matches = await screen.findAllByText('Neon Harbor');
    const card = matches.find((el) => el.closest('article')).closest('article');
    await user.click(within(card).getByRole('button', { name: 'Select seats' }));
    expect(await screen.findByText('Seat Selection Page')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { Header } from './Header.jsx';

function renderHeader(props = {}) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Header
          showFilters
          searchQuery=""
          onSearchChange={vi.fn()}
          city=""
          cities={['Mumbai', 'Pune']}
          onCityChange={vi.fn()}
          {...props}
        />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Header', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('has no native select elements and shows search clear button when query is present', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const { container } = renderHeader({ searchQuery: 'jazz', onSearchChange });
    expect(container.querySelector('select')).toBeNull();

    const clearBtns = screen.getAllByRole('button', { name: 'Clear search' });
    await user.click(clearBtns[0]);
    expect(onSearchChange).toHaveBeenCalledWith('');
  });

  it('opens CityMenu popover with check on selected city and supports keyboard navigation', async () => {
    const user = userEvent.setup();
    const onCityChange = vi.fn();
    renderHeader({ city: 'Pune', onCityChange });

    const cityBtn = screen.getAllByRole('button', { name: /Pune/i })[0];
    await user.click(cityBtn);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Home}{Enter}');
    expect(onCityChange).toHaveBeenCalledWith('');
  });

  it('hides city control when cities list is empty', () => {
    renderHeader({ cities: [] });
    expect(screen.queryByRole('button', { name: /All cities/i })).not.toBeInTheDocument();
  });

  it('renders authenticated account popover with name, email, My bookings, and Admin panel for staff', async () => {
    const user = userEvent.setup();
    writeSession({
      access: 'acc',
      refresh: 'ref',
      user: { id: 1, name: 'Admin Boss', email: 'boss@example.com', is_staff: true },
    });
    renderHeader();

    const avatarBtns = screen.getAllByRole('button', { name: 'Account menu' });
    await user.click(avatarBtns[0]);
    expect(screen.getByText('Admin Boss')).toBeInTheDocument();
    expect(screen.getByText('boss@example.com')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'My bookings' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Admin panel' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

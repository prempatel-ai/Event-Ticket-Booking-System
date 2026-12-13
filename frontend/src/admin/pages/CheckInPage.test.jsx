import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ToastProvider } from '../../ui/index.js';
import { CheckInPage } from './CheckInPage.jsx';

function renderCheckIn() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <CheckInPage />
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('CheckInPage', () => {
  test('renders loading skeleton then scanner, recent scans, gate stats, and supports code lookup + scan modal', async () => {
    const user = userEvent.setup();
    renderCheckIn();
    expect(screen.getByRole('status', { name: 'Loading gate check-in…' })).toBeInTheDocument();
    expect(await screen.findByText('Camera ready')).toBeInTheDocument();
    expect(screen.getAllByText('842').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'Recent scans' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Enter code' }));
    await user.type(screen.getByPlaceholderText('EVT-8F3'), 'EVT-8F3');
    expect(screen.getByText('2 matches')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Check in' })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Admit 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Scan next' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

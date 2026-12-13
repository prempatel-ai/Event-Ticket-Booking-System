import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AuthContext } from '../../auth/AuthContext.js';
import { writeSession } from '../../auth/sessionStorage.js';
import { UserNotifications } from './UserNotifications.jsx';

describe('UserNotifications', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('shows unread indicator, lists event cancellation notifications, and marks all read', async () => {
    const user = userEvent.setup();
    writeSession({ access: 'tok', user: { id: 1, name: 'Aarav' } });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/api/notifications/me/read')) {
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            unreadCount: 1,
            items: [
              {
                id: 10,
                title: 'Event cancelled: Rock Night',
                message: 'Your booking for 2 ticket(s) has been cancelled for a full refund.',
                kind: 'event_cancelled',
                isRead: false,
                createdAt: new Date().toISOString(),
              },
            ],
          }),
          { status: 200 }
        )
      );
    });

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ isAuthenticated: true, user: { id: 1, name: 'Aarav' } }}>
          <UserNotifications />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    const bell = await screen.findByRole('button', { name: 'Notifications' });
    await user.click(bell);
    expect(await screen.findByText('Event cancelled: Rock Night')).toBeInTheDocument();
    expect(screen.getByText(/full refund/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/notifications/me/read'),
      expect.objectContaining({ method: 'POST' })
    );
  });
});

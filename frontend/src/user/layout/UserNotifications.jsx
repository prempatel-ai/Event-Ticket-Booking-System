import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { useMenu } from '../../lib/useMenu.js';
import { Button, Muted } from '../../ui/index.js';
import { listMyNotifications, markMyNotificationsRead } from '../api/userApi.js';

function formatNotifTime(iso) {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function UserNotifPopover({ items, unreadCount, onMarkAllRead }) {
  return (
    <div
      role="menu"
      className="absolute right-0 mt-2 w-80 bg-surface border border-solid border-line rounded-12 shadow-seg p-2 z-50"
    >
      <div className="flex items-center justify-between px-2.5 py-1.5 border-0 border-b border-solid border-line-soft">
        <span className="text-13 font-semibold text-ink">Notifications</span>
        {unreadCount > 0 && (
          <Button variant="plain" size="sm" onClick={onMarkAllRead}>
            Mark all read
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-1 py-1 max-h-80 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-2.5 py-5 text-center">
            <Muted size={13}>No notifications yet.</Muted>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className="flex flex-col gap-1 px-2.5 py-2 rounded-8 hover:bg-canvas-alt transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-13 font-semibold text-ink leading-snug">{n.title}</span>
                {!n.isRead && (
                  <span
                    aria-label="Unread"
                    className="mt-1.5 w-2 h-2 rounded-full bg-brand shrink-0"
                  />
                )}
              </div>
              <p className="m-0 text-12 text-ink-2 leading-relaxed">{n.message}</p>
              <Muted size={11}>{formatNotifTime(n.createdAt)}</Muted>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** User-side notification bell + dropdown showing event cancellation alerts for booked users. */
export function UserNotifications() {
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState({ unreadCount: 0, items: [] });

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    const res = await listMyNotifications();
    setState(res);
  }, [isAuthenticated]);

  useEffect(() => {
    load();
  }, [load]);

  const { open, setOpen, wrapRef, btnRef } = useMenu(state.items.length);

  if (!isAuthenticated) return null;

  const toggle = () => {
    if (!open) load();
    setOpen((v) => !v);
  };

  const handleMarkAllRead = async () => {
    await markMyNotificationsRead();
    setState((prev) => ({
      unreadCount: 0,
      items: prev.items.map((it) => ({ ...it, isRead: true })),
    }));
  };

  return (
    <div ref={wrapRef} className="relative">
      <Button
        ref={btnRef}
        variant="ghost"
        size="sm"
        iconOnly
        icon="bell"
        iconSize={18}
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      />
      {state.unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand"
        />
      )}
      {open && (
        <UserNotifPopover
          items={state.items}
          unreadCount={state.unreadCount}
          onMarkAllRead={handleMarkAllRead}
        />
      )}
    </div>
  );
}

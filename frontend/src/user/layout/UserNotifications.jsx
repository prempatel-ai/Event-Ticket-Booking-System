import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useMenu } from '../../lib/useMenu.js';
import { Badge, Button, Icon, Muted } from '../../ui/index.js';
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

function NotificationItem({ item, onRead }) {
  const isCancel = item.kind === 'event_cancelled';
  return (
    <button
      type="button"
      onClick={() => !item.isRead && onRead(item.id)}
      className={`w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-10 border-0 cursor-pointer transition-colors ${
        item.isRead ? 'bg-transparent hover:bg-canvas-alt' : 'bg-brand-soft/40 hover:bg-brand-soft/60'
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 w-8 h-8 rounded-8 grid place-items-center shrink-0 ${
          isCancel ? 'bg-danger-soft text-danger-deep' : 'bg-brand-soft text-brand'
        }`}
      >
        <Icon name={isCancel ? 'xCircle' : 'bell'} size={16} />
      </span>
      <div className="min-w-0 flex-1 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-13 font-semibold text-ink leading-snug">{item.title}</span>
          {!item.isRead && (
            <span aria-label="Unread" className="mt-1.5 w-2 h-2 rounded-full bg-brand shrink-0" />
          )}
        </div>
        <p className="m-0 text-12 text-ink-2 leading-relaxed">{item.message}</p>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <Muted size={11}>{formatNotifTime(item.createdAt)}</Muted>
          {isCancel && <Badge tone="no">Refunded</Badge>}
        </div>
      </div>
    </button>
  );
}

function NotifEmptyState() {
  return (
    <div className="px-4 py-8 flex flex-col items-center gap-2 text-center">
      <span className="w-10 h-10 rounded-full bg-canvas-alt grid place-items-center text-muted">
        <Icon name="bell" size={18} />
      </span>
      <Muted size={13}>You’re all caught up. No notifications yet.</Muted>
    </div>
  );
}

function UserNotifPopover({ items, unreadCount, onMarkAllRead, onMarkOne, onClose }) {
  return (
    <div
      role="menu"
      className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-32px)] bg-surface border border-solid border-line rounded-16 shadow-modal overflow-hidden z-50"
    >
      <div className="flex items-center justify-between px-4 py-3 border-0 border-b border-solid border-line-soft">
        <div className="flex items-center gap-2">
          <span className="text-14 font-bold text-ink">Notifications</span>
          {unreadCount > 0 && <Badge tone="ps">{unreadCount} new</Badge>}
        </div>
        {unreadCount > 0 && <Button variant="ghost" size="sm" onClick={onMarkAllRead}>Mark all read</Button>}
      </div>
      <div className="flex flex-col gap-1 p-2 max-h-96 overflow-y-auto">
        {items.length === 0 ? <NotifEmptyState /> : items.map((n) => (
          <NotificationItem key={n.id} item={n} onRead={onMarkOne} />
        ))}
      </div>
      {items.length > 0 && (
        <div className="border-0 border-t border-solid border-line-soft px-4 py-2.5 bg-canvas-alt/50 text-center">
          <Link to="/bookings" onClick={onClose} className="text-13 font-semibold text-brand no-underline hover:underline">
            View my bookings
          </Link>
        </div>
      )}
    </div>
  );
}

function useUserNotifications(isAuthenticated) {
  const [state, setState] = useState({ unreadCount: 0, items: [] });

  const reload = useCallback(async () => {
    if (!isAuthenticated) return;
    const res = await listMyNotifications();
    setState(res);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    listMyNotifications().then((res) => { if (active) setState(res); });
    return () => { active = false; };
  }, [isAuthenticated]);

  const markAllRead = async () => {
    await markMyNotificationsRead();
    setState((prev) => ({ unreadCount: 0, items: prev.items.map((it) => ({ ...it, isRead: true })) }));
  };

  const markOne = async (id) => {
    await markMyNotificationsRead(id);
    setState((prev) => {
      const items = prev.items.map((it) => (it.id === id ? { ...it, isRead: true } : it));
      return { unreadCount: items.filter((it) => !it.isRead).length, items };
    });
  };

  return { state, reload, markAllRead, markOne };
}

/** User-side notification bell + dropdown showing event cancellation alerts for booked users. */
export function UserNotifications() {
  const { isAuthenticated } = useAuth();
  const { state, reload, markAllRead, markOne } = useUserNotifications(isAuthenticated);
  const { open, setOpen, wrapRef, btnRef } = useMenu(state.items.length);

  if (!isAuthenticated) return null;

  return (
    <div ref={wrapRef} className="relative">
      <Button
        ref={btnRef} variant="ghost" size="sm" iconOnly icon="bell" iconSize={18}
        aria-label="Notifications" aria-haspopup="menu" aria-expanded={open}
        onClick={() => { if (!open) reload(); setOpen((v) => !v); }}
      />
      {state.unreadCount > 0 && (
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand" />
      )}
      {open && (
        <UserNotifPopover
          items={state.items} unreadCount={state.unreadCount}
          onMarkAllRead={markAllRead} onMarkOne={markOne} onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

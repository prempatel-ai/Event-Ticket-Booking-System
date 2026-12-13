import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useAsync } from '../../lib/useAsync.js';
import { useMenu } from '../../lib/useMenu.js';
import { Badge, Button, Muted, TextLink } from '../../ui/index.js';
import { loadAdminSettings, subscribeAdminSettings } from '../adminSettings.js';

const SEEN_KEY = 'eh_notif_seen_id';

function readSeenId() {
  try {
    return localStorage.getItem(SEEN_KEY) || '';
  } catch {
    return '';
  }
}

function writeSeenId(id) {
  try {
    if (id) localStorage.setItem(SEEN_KEY, String(id));
  } catch {
    /* ignore storage failures */
  }
}

function NotificationRow({ item, onClose }) {
  const label = item.target ? `${item.actor} ${item.action} ${item.target}` : `${item.actor} ${item.action}`;
  return (
    <Link
      to="/admin/activity"
      role="menuitem"
      onClick={onClose}
      className="flex flex-col gap-0.5 px-2.5 py-2 rounded-8 no-underline hover:bg-canvas-alt transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-13 font-medium text-ink truncate">{label}</span>
        <Badge tone={item.tone} className="shrink-0 whitespace-nowrap">
          {item.badge}
        </Badge>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Muted size={12} className="truncate">{item.detail || item.relTime}</Muted>
        <Muted size={11} className="shrink-0">{item.relTime}</Muted>
      </div>
    </Link>
  );
}

function NotificationPopover({ items, unread, onMarkRead, onClose }) {
  return (
    <div
      role="menu"
      className="absolute right-0 mt-2 w-80 bg-surface border border-solid border-line rounded-12 shadow-seg p-2 z-50"
    >
      <div className="flex items-center justify-between px-2.5 py-1.5 border-0 border-b border-solid border-line-soft">
        <span className="text-13 font-semibold text-ink">Notifications</span>
        {unread && (
          <Button variant="plain" size="sm" onClick={onMarkRead}>
            Mark read
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-0.5 py-1 max-h-80 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-2.5 py-4 text-center">
            <Muted size={13}>No recent activity yet.</Muted>
          </div>
        ) : (
          items.map((n) => <NotificationRow key={n.id} item={n} onClose={onClose} />)
        )}
      </div>
      <div className="border-0 border-t border-solid border-line-soft pt-2 pb-1 text-center">
        <TextLink to="/admin/activity" onClick={onClose} className="text-13">
          View all activity
        </TextLink>
      </div>
    </div>
  );
}

/** Bell trigger and dropdown popover showing recent EventHub activity notifications. */
export function NotificationDropdown() {
  const [seenId, setSeenId] = useState(readSeenId);
  const [prefs, setPrefs] = useState(loadAdminSettings);
  useEffect(() => subscribeAdminSettings(() => setPrefs(loadAdminSettings())), []);

  const { data, reload } = useAsync(() => adminApi.activity.list({ limit: 15 }), []);
  const items = (data || [])
    .filter((item) => {
      if (item.type === 'booking' && !prefs.notifyBookings) return false;
      if (item.type === 'cancellation' && !prefs.notifyCancellations) return false;
      if (item.type === 'event' && !prefs.notifyEvents) return false;
      return true;
    })
    .slice(0, 6);
  const latestId = items[0]?.id || '';
  const unread = Boolean(latestId && latestId !== seenId);
  const { open, setOpen, wrapRef, btnRef } = useMenu(items.length);

  const markRead = () => {
    if (latestId) {
      writeSeenId(latestId);
      setSeenId(latestId);
    }
  };

  const toggle = () => {
    if (!open) reload();
    setOpen((v) => !v);
  };

  const close = () => {
    markRead();
    setOpen(false);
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
      {unread && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand"
        />
      )}
      {open && (
        <NotificationPopover
          items={items}
          unread={unread}
          onMarkRead={markRead}
          onClose={close}
        />
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useAsync } from '../../lib/useAsync.js';
import { useMenu } from '../../lib/useMenu.js';
import { Badge, Button, Icon, Muted, TextLink } from '../../ui/index.js';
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

const ICON_BY_TYPE = {
  booking: { name: 'receipt', cls: 'bg-brand-soft text-brand' },
  cancellation: { name: 'xCircle', cls: 'bg-danger-soft text-danger-deep' },
  event: { name: 'calendar', cls: 'bg-canvas-alt text-ink-2' },
};

function NotificationRow({ item, onClose }) {
  const label = item.target ? `${item.actor} ${item.action} ${item.target}` : `${item.actor} ${item.action}`;
  const icon = ICON_BY_TYPE[item.type] || ICON_BY_TYPE.booking;

  return (
    <Link
      to="/admin/activity"
      role="menuitem"
      onClick={onClose}
      className="flex items-start gap-3 px-3 py-2.5 rounded-10 no-underline hover:bg-canvas-alt transition-colors"
    >
      <span aria-hidden="true" className={`mt-0.5 w-8 h-8 rounded-8 grid place-items-center shrink-0 ${icon.cls}`}>
        <Icon name={icon.name} size={16} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-13 font-medium text-ink leading-snug">{label}</span>
          <Badge tone={item.tone} className="shrink-0 whitespace-nowrap">{item.badge}</Badge>
        </div>
        <div className="flex items-center justify-between gap-2 text-12 text-muted tabular-nums">
          <span className="truncate">{item.detail || 'Activity'}</span>
          <span className="shrink-0">{item.relTime}</span>
        </div>
      </div>
    </Link>
  );
}

function NotificationPopover({ items, unread, onMarkRead, onClose }) {
  return (
    <div
      role="menu"
      className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-24px)] bg-surface border border-solid border-line rounded-16 shadow-modal overflow-hidden z-50"
    >
      <div className="flex items-center justify-between px-4 py-3 border-0 border-b border-solid border-line-soft">
        <div className="flex items-center gap-2">
          <span className="text-14 font-bold text-ink">Notifications</span>
          {unread && <Badge tone="ps">New</Badge>}
        </div>
        {unread && (
          <Button variant="ghost" size="sm" onClick={onMarkRead}>Mark read</Button>
        )}
      </div>
      <div className="flex flex-col gap-1 p-2 max-h-96 overflow-y-auto">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Muted size={13}>No recent activity yet.</Muted>
          </div>
        ) : (
          items.map((n) => <NotificationRow key={n.id} item={n} onClose={onClose} />)
        )}
      </div>
      <div className="border-0 border-t border-solid border-line-soft px-4 py-2.5 bg-canvas-alt/50 text-center">
        <TextLink to="/admin/activity" onClick={onClose} className="text-13 font-semibold">
          View all activity
        </TextLink>
      </div>
    </div>
  );
}

function filterNotifications(data, prefs) {
  return (data || [])
    .filter((item) => {
      if (item.type === 'booking' && !prefs.notifyBookings) return false;
      if (item.type === 'cancellation' && !prefs.notifyCancellations) return false;
      if (item.type === 'event' && !prefs.notifyEvents) return false;
      return true;
    })
    .slice(0, 6);
}

/** Bell trigger and dropdown popover showing recent EventHub activity notifications. */
export function NotificationDropdown() {
  const [seenId, setSeenId] = useState(readSeenId);
  const [prefs, setPrefs] = useState(loadAdminSettings);
  useEffect(() => subscribeAdminSettings(() => setPrefs(loadAdminSettings())), []);

  const { data, reload } = useAsync(() => adminApi.activity.list({ limit: 15 }), []);
  const items = filterNotifications(data, prefs);
  const latestId = items[0]?.id || '';
  const unread = Boolean(latestId && latestId !== seenId);
  const { open, setOpen, wrapRef, btnRef } = useMenu(items.length);

  const markRead = () => {
    if (!latestId) return;
    writeSeenId(latestId);
    setSeenId(latestId);
  };

  return (
    <div ref={wrapRef} className="relative">
      <Button
        ref={btnRef} variant="ghost" size="sm" iconOnly icon="bell" iconSize={18}
        aria-label="Notifications" aria-haspopup="menu" aria-expanded={open}
        onClick={() => { if (!open) reload(); setOpen((v) => !v); }}
      />
      {unread && (
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand" />
      )}
      {open && (
        <NotificationPopover
          items={items} unread={unread} onMarkRead={markRead}
          onClose={() => { markRead(); setOpen(false); }}
        />
      )}
    </div>
  );
}

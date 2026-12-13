import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useAsync } from '../../lib/useAsync.js';
import { useMenu } from '../../lib/useMenu.js';
import { Badge, Button, Muted, TextLink } from '../../ui/index.js';

function NotificationRow({ item, onClose }) {
  return (
    <Link
      to="/admin/activity"
      role="menuitem"
      onClick={onClose}
      className="flex flex-col gap-0.5 px-2.5 py-2 rounded-8 no-underline hover:bg-canvas-alt transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-13 font-medium text-ink truncate">
          {item.actor} {item.action}
        </span>
        <Badge tone={item.tone} className="shrink-0 whitespace-nowrap">
          {item.badge}
        </Badge>
      </div>
      <Muted size={12}>{item.relTime}</Muted>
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
      <div className="flex flex-col gap-0.5 py-1">
        {items.map((n) => (
          <NotificationRow key={n.id} item={n} onClose={onClose} />
        ))}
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
  const [unread, setUnread] = useState(true);
  const { data } = useAsync(() => adminApi.activity.list(), []);
  const items = (data || []).slice(0, 4);
  const { open, setOpen, wrapRef, btnRef } = useMenu(items.length);
  const close = () => { setUnread(false); setOpen(false); };
  return (
    <div ref={wrapRef} className="relative">
      <Button
        ref={btnRef} variant="ghost" size="sm" iconOnly icon="bell" iconSize={18}
        aria-label="Notifications" aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      {unread && <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand" />}
      {open && <NotificationPopover items={items} unread={unread} onMarkRead={() => setUnread(false)} onClose={close} />}
    </div>
  );
}

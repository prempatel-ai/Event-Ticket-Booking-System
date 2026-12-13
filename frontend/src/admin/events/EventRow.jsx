import { cx } from '../../lib/cx.js';
import { formatCount } from '../../lib/format.js';
import { useFeaturedEvents } from '../../lib/useFeaturedEvents.js';
import { Badge, Button, Menu, Muted, ProgressBar, Td, Tr } from '../../ui/index.js';
import { CATEGORY_LABELS, CATEGORY_TILES, STATUS_BADGES } from './constants.js';

const BAR_COLOR = { sold_out: 'danger', started: 'warning' };

function EventTitleCell({ event, featured }) {
  const tileBg = CATEGORY_TILES[event.category] || 'bg-brand-tint';
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={cx(
          'w-11 h-11 rounded-10 grid place-items-center font-semibold text-13 flex-none',
          tileBg
        )}
      >
        {event.initials}
      </span>
      <div>
        <div className="flex items-center gap-2">
          <b>{event.name}</b>
          {featured && <Badge tone="ok">Featured</Badge>}
        </div>
        <Muted size={13}>
          {event.venue} · {event.city}
        </Muted>
      </div>
    </div>
  );
}

function SeatsCell({ event }) {
  const filled = Math.max(0, event.capacity - event.seatsLeft);
  return (
    <Td className="w-48">
      <div className="flex justify-between text-13">
        <b>{formatCount(event.seatsLeft)} left</b>
        <Muted size={13} as="span">
          of {formatCount(event.capacity)}
        </Muted>
      </div>
      <ProgressBar
        value={filled}
        max={event.capacity || 1}
        width="100%"
        tone={BAR_COLOR[event.status] || 'brand'}
        label={`${event.name} seats sold`}
      />
    </Td>
  );
}

function RowActions({ showAddSeats, menuItems, onEdit, onAddSeats }) {
  return (
    <div className="flex gap-2 justify-end">
      <Button variant="ghost" size="sm" onClick={onEdit}>Edit</Button>
      {showAddSeats && <Button variant="ghost" size="sm" onClick={onAddSeats}>Add seats</Button>}
      <Menu label="More actions" items={menuItems} />
    </div>
  );
}

/** Single desktop table row for an event matching `Main.dc.html`. */
export function EventRow({ event, onEdit, onAddSeats, onViewBookings, onCopyCode }) {
  const { isFeatured, toggleFeatured } = useFeaturedEvents();
  const featured = isFeatured(event.id);
  const [statusTone, statusLabel] = STATUS_BADGES[event.status] || ['ps', event.status];
  const showAddSeats = event.status !== 'started' && event.status !== 'past';
  const menuItems = [
    { id: 'feature', label: featured ? 'Remove from featured' : 'Add to featured', onSelect: () => toggleFeatured(event.id) },
    { id: 'bookings', label: 'View bookings', onSelect: onViewBookings },
    { id: 'copy', label: 'Copy event code', onSelect: onCopyCode },
  ];
  return (
    <Tr>
      <Td><EventTitleCell event={event} featured={featured} /></Td>
      <Td><Badge tone="ps">{CATEGORY_LABELS[event.category] || event.category}</Badge></Td>
      <Td><b className="font-semibold">{event.dayLabel}</b><Muted size={13}>{event.timeLabel}</Muted></Td>
      <Td>{event.priceLabel}</Td>
      <SeatsCell event={event} />
      <Td><Badge tone={statusTone}>{statusLabel}</Badge></Td>
      <Td><RowActions showAddSeats={showAddSeats} menuItems={menuItems} onEdit={onEdit} onAddSeats={onAddSeats} /></Td>
    </Tr>
  );
}

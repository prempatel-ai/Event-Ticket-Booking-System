import { cx } from '../../lib/cx.js';
import { formatCount } from '../../lib/format.js';
import { useFeaturedEvents } from '../../lib/useFeaturedEvents.js';
import { Badge, Button, Card, Muted, ProgressBar } from '../../ui/index.js';
import { CATEGORY_LABELS, CATEGORY_TILES, STATUS_BADGES } from './constants.js';

const BAR_COLOR = { sold_out: 'danger', started: 'warning' };

function CardTop({ event }) {
  const [statusTone, statusLabel] = STATUS_BADGES[event.status] || ['ps', event.status];
  const tileBg = CATEGORY_TILES[event.category] || 'bg-brand-tint';
  return (
    <div className="flex gap-3 items-center">
      <span
        aria-hidden="true"
        className={cx(
          'w-12 h-12 rounded-10 grid place-items-center font-semibold text-14 flex-none',
          tileBg
        )}
      >
        {event.initials}
      </span>
      <div className="flex-1 min-w-0">
        <b className="text-16">{event.name}</b>
        <Muted size={13}>
          {event.venue} · {event.city}
        </Muted>
      </div>
      <Badge tone={statusTone}>{statusLabel}</Badge>
    </div>
  );
}

function CardMeta({ event }) {
  const filled = Math.max(0, event.capacity - event.seatsLeft);
  return (
    <>
      <div className="flex justify-between items-center mt-3.5 text-13">
        <b className="font-semibold">
          {event.dayLabel} · {event.timeLabel}
        </b>
        <Badge tone="ps">{CATEGORY_LABELS[event.category] || event.category}</Badge>
      </div>
      <div className="flex justify-between items-baseline mt-3 text-13">
        <span>
          <b>{formatCount(event.seatsLeft)} left</b>{' '}
          <Muted size={13} as="span">
            of {formatCount(event.capacity)}
          </Muted>
        </span>
        <b>{event.priceLabel}</b>
      </div>
      <ProgressBar
        value={filled}
        max={event.capacity || 1}
        width="100%"
        tone={BAR_COLOR[event.status] || 'brand'}
        label={`${event.name} seats sold`}
        className="mt-2"
      />
    </>
  );
}

/** Single mobile event card matching `MForm.dc.html`. */
export function EventCard({ event, onEdit, onAddSeats }) {
  const { isFeatured, toggleFeatured } = useFeaturedEvents();
  const featured = isFeatured(event.id);
  const showAddSeats = event.status !== 'started' && event.status !== 'past';
  return (
    <Card padding="md">
      <CardTop event={event} />
      <CardMeta event={event} />
      <div className="flex gap-2 mt-3.5">
        <Button variant={featured ? 'primary' : 'ghost'} size="sm" onClick={() => toggleFeatured(event.id)}>
          {featured ? 'Featured' : 'Feature'}
        </Button>
        <Button variant="ghost" onClick={onEdit} className="flex-1">
          Edit
        </Button>
        {showAddSeats && (
          <Button variant="ghost" onClick={onAddSeats} className="flex-1">
            Add seats
          </Button>
        )}
      </div>
    </Card>
  );
}

import { isLowSeats } from '../../api/status.js';
import { Badge, Button, Card, Icon, Muted, SectionTitle } from '../../ui/index.js';

/**
 * Mobile Overview card listing sold-out upcoming events and low-seat events.
 * @param {{ events: import('../../api/types.js').AdminEvent[], onSelectEvent: (id: string) => void }} props
 */
export function NeedsAttention({ events, onSelectEvent }) {
  const items = events.filter((ev) => ev.status === 'sold_out' || isLowSeats(ev));
  if (items.length === 0) return null;

  return (
    <Card padding="none" className="p-4 pb-1">
      <div className="flex justify-between items-center mb-3">
        <SectionTitle className="text-16">Needs attention</SectionTitle>
        <Badge tone="wa">{items.length}</Badge>
      </div>
      {items.map((ev) => {
        const isSoldOut = ev.status === 'sold_out';
        const caption = isSoldOut
          ? 'No seats left · add seats?'
          : `${ev.seatsLeft} of ${ev.capacity} seats left · ${ev.status}`;
        return (
          <Button
            key={ev.id}
            variant="plain"
            onClick={() => onSelectEvent(ev.id)}
            className="w-full justify-start text-left gap-3 min-h-14 px-0 border-0 border-t border-solid border-line-soft rounded-none font-normal"
          >
            <div className="flex-1 min-w-0">
              <b className="text-15 text-ink">{ev.name}</b>
              <Muted size={13}>{caption}</Muted>
            </div>
            <Badge tone={isSoldOut ? 'no' : 'wa'}>{isSoldOut ? 'Sold out' : 'Low'}</Badge>
            <span className="text-subtle">
              <Icon name="chevronRight" size={18} />
            </span>
          </Button>
        );
      })}
    </Card>
  );
}

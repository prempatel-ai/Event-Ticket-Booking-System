import { Badge, Card, Muted, SectionTitle, TextLink } from '../../ui/index.js';

const STATUS_BADGE = {
  upcoming: ['ok', 'Upcoming'],
  started: ['wa', 'Started'],
  sold_out: ['no', 'Sold out'],
  past: ['ps', 'Past'],
  draft: ['ps', 'Draft'],
};

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/**
 * Mobile Overview preview card showing the next 3 non-past events.
 * @param {{ events: import('../../api/types.js').AdminEvent[] }} props
 */
export function UpcomingPreview({ events }) {
  const preview = events.filter((e) => e.status !== 'past').slice(0, 3);
  return (
    <Card padding="none" className="p-4 pb-1">
      <div className="flex justify-between items-center mb-3">
        <SectionTitle className="text-16">Upcoming events</SectionTitle>
        <TextLink to="/admin/events" className="text-14">
          View all
        </TextLink>
      </div>
      {preview.map((ev) => {
        const d = new Date(ev.startsAt);
        const [tone, label] = STATUS_BADGE[ev.status] || ['ps', ev.status];
        return (
          <div
            key={ev.id}
            className="flex items-center gap-3 min-h-16 border-0 border-t border-solid border-line-soft"
          >
            <div className="w-12 h-13 rounded-10 bg-neutral-soft flex flex-col items-center justify-center flex-none">
              <span className="text-11 font-semibold text-muted">{MONTHS[d.getUTCMonth()]}</span>
              <b className="text-18 leading-tight">{d.getUTCDate()}</b>
            </div>
            <div className="flex-1 min-w-0">
              <b className="text-15">{ev.name}</b>
              <Muted size={13}>
                {ev.venue} · {ev.city}
              </Muted>
            </div>
            <div className="text-right">
              <Badge tone={tone}>{label}</Badge>
              <Muted size={12} className="mt-1">
                {ev.seatsLeft} left
              </Muted>
            </div>
          </div>
        );
      })}
    </Card>
  );
}

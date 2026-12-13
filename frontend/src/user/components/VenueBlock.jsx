import { Card, SectionTitle } from '../../ui/index.js';
import { formatAddress } from '../model/eventModel.js';

/** Venue and address block for EventPage. */
export function VenueBlock({ event }) {
  const full = formatAddress(event);
  return (
    <section className="space-y-3">
      <SectionTitle>Venue</SectionTitle>
      <Card className="p-4 space-y-1">
        <div className="text-14 font-semibold text-ink">{event.venue}</div>
        {full && <p className="text-13 text-muted">{full}</p>}
      </Card>
    </section>
  );
}

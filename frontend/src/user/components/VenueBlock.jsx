import { SectionTitle } from '../../ui/index.js';
import { formatAddress } from '../model/eventModel.js';

/** AirEvent "Where you'll be" venue and address block for EventPage. */
export function VenueBlock({ event }) {
  const full = formatAddress(event);
  const cityState = [event.city, event.state].filter(Boolean).join(', ');

  return (
    <section className="space-y-3">
      <SectionTitle className="text-22">Where you’ll be</SectionTitle>
      {full && <p className="m-0 text-15 text-ink">{full}</p>}
      <div className="w-full h-44 rounded-16 bg-success-soft flex flex-col items-center justify-center px-6 text-center text-ink-2">
        <div className="text-15 font-semibold text-ink">{event.venue}</div>
        {cityState && <div className="mt-1 text-13 text-muted">{cityState}</div>}
      </div>
    </section>
  );
}

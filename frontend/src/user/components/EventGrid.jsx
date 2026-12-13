import { EventCard } from './EventCard.jsx';

/** Responsive 4-column AirHome grid of public event cards. */
export function EventGrid({ events }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

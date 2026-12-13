import { EventCard } from './EventCard.jsx';

/** Responsive grid of public event cards. */
export function EventGrid({ events }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

import { EventCard } from './EventCard.jsx';

/** Responsive AirHome grid: 2 columns on mobile, 4 columns on desktop. */
export function EventGrid({ events }) {
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

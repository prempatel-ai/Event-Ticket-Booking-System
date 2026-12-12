import { Muted, PageTitle } from '../../ui/index.js';

/** Placeholder New Event page (implemented in Ticket 12). */
export function NewEventPage() {
  return (
    <div className="flex flex-col gap-3">
      <PageTitle>New event</PageTitle>
      <Muted>The new event form arrives in Part 2.</Muted>
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { getEventDetail } from '../api/userApi.js';
import { EventImage } from '../components/EventImage.jsx';
import { LineupList } from '../components/LineupList.jsx';
import { EventPageSkeleton } from '../components/skeletons/EventPageSkeleton.jsx';
import { TicketBox } from '../components/TicketBox.jsx';
import { VenueBlock } from '../components/VenueBlock.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function EventDetailBody({ event }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  return (
    <div className="space-y-6">
      <PageTitle className="text-30">{event.name}</PageTitle>
      <EventImage event={event} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <SectionTitle>{event.categoryLabel} at {event.venue}{event.city ? `, ${event.city}` : ''}</SectionTitle>
            <p className="mt-1 text-14 text-muted tabular-nums">{day}, {time} · {event.code}</p>
          </div>
          {event.description && (
            <div className="border-t border-line pt-6 space-y-2">
              <SectionTitle>About this event</SectionTitle>
              <p className="text-15 text-ink-2 whitespace-pre-line">{event.description}</p>
            </div>
          )}
          <div className="border-t border-line pt-6"><LineupList lineup={event.lineup} /></div>
          <div className="border-t border-line pt-6"><VenueBlock event={event} /></div>
          <div className="border-t border-line pt-6 space-y-2">
            <SectionTitle>Good to know</SectionTitle>
            <p className="text-14 text-muted">Bookings can be cancelled anytime before the event starts. Seats are released immediately upon cancellation.</p>
          </div>
        </div>
        <div><TicketBox event={event} /></div>
      </div>
    </div>
  );
}

/** Public AirEvent detail page showing description, lineup, venue, and ticket selection. */
export function EventPage() {
  const { id } = useParams();
  const { data: event, loading, error, reload } = useAsync(() => getEventDetail(id), [id]);

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-5">
        <Link to="/" className="inline-block text-14 font-semibold text-brand no-underline hover:underline">
          ← Back to events
        </Link>
        {loading && <EventPageSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load event.'} onRetry={reload} />}
        {!loading && !error && event && <EventDetailBody event={event} />}
      </div>
    </UserLayout>
  );
}

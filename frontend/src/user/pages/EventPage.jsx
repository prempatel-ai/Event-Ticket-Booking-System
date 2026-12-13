import { Link, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, ErrorBanner, PageTitle } from '../../ui/index.js';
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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <EventImage event={event} />
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">{event.categoryLabel}</Badge>
            <span className="text-13 text-muted tabular-nums">
              {day} · {time}
            </span>
            <span className="text-12 text-muted tabular-nums">· {event.code}</span>
          </div>
          <PageTitle>{event.name}</PageTitle>
          {event.description && <p className="text-14 text-ink-2 whitespace-pre-line">{event.description}</p>}
        </div>
        <LineupList lineup={event.lineup} />
        <VenueBlock event={event} />
      </div>
      <div>
        <TicketBox event={event} />
      </div>
    </div>
  );
}

/** Public event detail page showing description, lineup, venue, and ticket selection. */
export function EventPage() {
  const { id } = useParams();
  const { data: event, loading, error, reload } = useAsync(() => getEventDetail(id), [id]);

  return (
    <UserLayout>
      <div className="space-y-4">
        <Link to="/" className="inline-block text-13 font-medium text-brand no-underline hover:underline">
          ← Back to events
        </Link>
        {loading && <EventPageSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load event.'} onRetry={reload} />}
        {!loading && !error && event && <EventDetailBody event={event} />}
      </div>
    </UserLayout>
  );
}

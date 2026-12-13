import { Link, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { getEventDetail } from '../api/userApi.js';
import { EventGallery } from '../components/EventImage.jsx';
import { LineupList } from '../components/LineupList.jsx';
import { EventPageSkeleton } from '../components/skeletons/EventPageSkeleton.jsx';
import { TicketBox } from '../components/TicketBox.jsx';
import { VenueBlock } from '../components/VenueBlock.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { getCategoryBlueprint } from '../model/categoryBlueprints.js';

function HighlightsRow({ items }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-12 border border-line bg-canvas-alt px-4 py-3">
          <div className="text-11 font-semibold uppercase tracking-wider text-muted">{item.label}</div>
          <div className="mt-1 text-13 font-semibold text-ink">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

function EventMainColumn({ event, day, time, blueprint }) {
  return (
    <div className="space-y-6 lg:col-span-2">
      <div>
        <SectionTitle className="text-22">
          {event.categoryLabel} at {event.venue}
          {event.city ? `, ${event.city}` : ''}
        </SectionTitle>
        <p className="mt-1 text-14 text-muted tabular-nums">
          {day}, {time} · {event.code}
        </p>
      </div>
      <HighlightsRow items={blueprint.highlights} />
      <div className="border-t border-line pt-6 space-y-2.5">
        <SectionTitle className="text-22">{blueprint.aboutHeading}</SectionTitle>
        <p className="m-0 text-15 text-ink-2 whitespace-pre-line leading-relaxed">{blueprint.aboutText}</p>
      </div>
      {event.lineup?.length > 0 && (
        <div className="border-t border-line pt-6">
          <LineupList lineup={event.lineup} heading={blueprint.lineupHeading} />
        </div>
      )}
      <div className="border-t border-line pt-6">
        <VenueBlock event={event} />
      </div>
      <div className="border-t border-line pt-6 space-y-2.5">
        <SectionTitle className="text-22">Good to know</SectionTitle>
        <p className="m-0 text-14 text-muted">{blueprint.goodToKnow}</p>
      </div>
    </div>
  );
}

function EventDetailBody({ event }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const blueprint = getCategoryBlueprint(event);

  return (
    <div className="space-y-6">
      <PageTitle className="text-30 tracking-tight">{event.name}</PageTitle>
      <EventGallery event={event} />
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 items-start">
        <EventMainColumn event={event} day={day} time={time} blueprint={blueprint} />
        <div className="lg:sticky lg:top-24">
          <TicketBox event={event} />
        </div>
      </div>
    </div>
  );
}

/** Public AirEvent detail page showing gallery, category-driven blueprint details, lineup, venue, and booking box. */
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

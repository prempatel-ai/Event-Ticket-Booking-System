import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { ErrorBanner, PageTitle, SectionTitle, Button } from '../../ui/index.js';
import { getEventDetail } from '../api/userApi.js';
import { EventGallery } from '../components/EventImage.jsx';
import { LineupList } from '../components/LineupList.jsx';
import { EventPageSkeleton } from '../components/skeletons/EventPageSkeleton.jsx';
import { TicketBox } from '../components/TicketBox.jsx';
import { VenueLayoutPreview } from '../components/VenueLayoutPreview.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { getCategoryBlueprint } from '../model/categoryBlueprints.js';
import { formatAddress } from '../model/eventModel.js';
import { useWishlist } from '../model/useWishlist.js';

function EventFactsGrid({ event, day, time }) {
  const address = formatAddress(event);
  const facts = [
    { label: 'When', value: `${day} · ${time}` },
    { label: 'Venue', value: address || event.venue },
    { label: 'Category', value: `${event.categoryLabel} · ${event.code}` },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {facts.map((item) => (
        <div key={item.label} className="rounded-12 border border-line bg-canvas-alt px-4 py-3">
          <div className="text-11 font-semibold uppercase tracking-wider text-muted">{item.label}</div>
          <div className="mt-1 text-13 font-semibold text-ink">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

function parseDescription(raw) {
  const text = (raw || '').trim();
  const match = text.match(/\n*\s*Official Trailer:\s*(https?:\/\/\S+)/i);
  if (!match) return { synopsis: text, trailerUrl: '' };
  return {
    synopsis: text.replace(match[0], '').trim(),
    trailerUrl: match[1],
  };
}

function EventMainColumn({ event, day, time, blueprint }) {
  const { synopsis, trailerUrl } = parseDescription(event.description);

  return (
    <div className="space-y-6 lg:col-span-2">
      <EventFactsGrid event={event} day={day} time={time} />
      {synopsis && (
        <section className="border-t border-line pt-6 space-y-3">
          <SectionTitle className="text-22">{blueprint.aboutHeading}</SectionTitle>
          <p className="m-0 text-15 text-ink-2 whitespace-pre-line leading-relaxed">{synopsis}</p>
          {trailerUrl && (
            <Button
              as="a"
              href={trailerUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost"
              size="sm"
              icon="film"
              className="no-underline"
            >
              Watch official trailer
            </Button>
          )}
        </section>
      )}
      {event.lineup?.length > 0 && (
        <div className="border-t border-line pt-6">
          <LineupList lineup={event.lineup} heading={blueprint.lineupHeading} category={event.category} />
        </div>
      )}
      <div className="border-t border-line pt-6">
        <VenueLayoutPreview category={event.category} />
      </div>
    </div>
  );
}

function EventDetailBody({ event }) {
  const now = useNow();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { has, toggle } = useWishlist();
  const saved = has(event.id);
  const { day, time } = formatEventDate(event.startsAt, now);
  const blueprint = getCategoryBlueprint(event);

  const onSave = () => {
    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/events/${event.id}`)}`);
      return;
    }
    toggle(event.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle className="text-30 tracking-tight">{event.name}</PageTitle>
        <Button variant="ghost" size="sm" icon={saved ? 'heartFilled' : 'heart'} onClick={onSave} className={saved ? 'text-danger' : ''}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>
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

/** Public AirEvent detail page showing gallery, dynamic event details, description, and cast/lineup. */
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

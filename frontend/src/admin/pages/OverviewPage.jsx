import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useNow } from '../../lib/clock.js';
import { useAsync } from '../../lib/useAsync.js';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { Button, ErrorBanner, Icon, InlineLoading, Muted, PageTitle } from '../../ui/index.js';
import { EventsPanel } from '../events/EventsPanel.jsx';
import { ActivityFeed } from '../overview/ActivityFeed.jsx';
import { BookingsChart } from '../overview/BookingsChart.jsx';
import { HappeningNow } from '../overview/HappeningNow.jsx';
import { NeedsAttention } from '../overview/NeedsAttention.jsx';
import { StatGrid } from '../overview/StatGrid.jsx';
import { UpcomingPreview } from '../overview/UpcomingPreview.jsx';

function MobileOverview({ overview, events, onEdit }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Muted size={13}>{overview.mobileDateLabel}</Muted>
        <PageTitle className="mt-0.5">Overview</PageTitle>
      </div>
      <div className="flex gap-3">
        <Button as={Link} to="/admin/events/new" className="flex-1 no-underline">
          + New event
        </Button>
        <Button as={Link} to="/admin/check-in" variant="ghost" iconOnly aria-label="Scan tickets">
          <Icon name="scan" size={22} />
        </Button>
      </div>
      <StatGrid stats={overview.stats} compact />
      <NeedsAttention events={events} onSelectEvent={onEdit} />
      <BookingsChart weeklyBookings={overview.weeklyBookings} compact />
      <HappeningNow happeningNow={overview.happeningNow} compact />
      <UpcomingPreview events={events} />
      <ActivityFeed activity={overview.activity} summary={overview.activitySummary} compact />
    </div>
  );
}

function DesktopOverview({ overview }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-end gap-4 flex-wrap">
        <div>
          <PageTitle>Good events, sold out.</PageTitle>
          <Muted size={17} className="mt-3 mb-0">
            Seats, bookings and the gate in one daily view.
          </Muted>
        </div>
        <Button as={Link} to="/admin/events/new" className="no-underline">
          + New event
        </Button>
      </div>
      <StatGrid stats={overview.stats} />
      <div className="grid grid-cols-5 gap-6 items-start">
        <BookingsChart weeklyBookings={overview.weeklyBookings} />
        <HappeningNow happeningNow={overview.happeningNow} />
      </div>
      <EventsPanel embedded />
      <ActivityFeed activity={overview.activity} summary={overview.activitySummary} />
    </div>
  );
}

/** Admin Overview page (desktop 1440px and mobile 390px layouts). */
export function OverviewPage() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const navigate = useNavigate();
  const now = useNow();
  const nowKey = now.toISOString().slice(0, 13);
  const ov = useAsync(() => adminApi.overview(), []);
  const ev = useAsync(() => adminApi.events.list({ now }), [nowKey]);

  if (ov.loading || ev.loading) return <InlineLoading label="Loading overview…" />;
  if (ov.error || ev.error) {
    return (
      <ErrorBanner
        message="Couldn't load overview."
        onRetry={() => {
          ov.reload();
          ev.reload();
        }}
      />
    );
  }
  if (!isDesktop) {
    return (
      <MobileOverview
        overview={ov.data}
        events={ev.data}
        onEdit={(id) => navigate(`/admin/events?edit=${id}`)}
      />
    );
  }
  return <DesktopOverview overview={ov.data} />;
}

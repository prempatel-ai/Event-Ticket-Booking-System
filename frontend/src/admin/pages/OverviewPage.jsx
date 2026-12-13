import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { useNow } from '../../lib/clock.js';
import { useAsync } from '../../lib/useAsync.js';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, ErrorBanner, Icon, Muted, useToast } from '../../ui/index.js';
import { OverviewSkeleton } from '../overview/OverviewSkeleton.jsx';
import { EventsPanel } from '../events/EventsPanel.jsx';
import { ActivityFeed } from '../overview/ActivityFeed.jsx';
import { BookingsChart } from '../overview/BookingsChart.jsx';
import { HappeningNow } from '../overview/HappeningNow.jsx';
import { NeedsAttention } from '../overview/NeedsAttention.jsx';
import { StatGrid } from '../overview/StatGrid.jsx';
import { UpcomingPreview } from '../overview/UpcomingPreview.jsx';

function MobileOverview({ overview, events, onEdit, onStartCheckIn, startingCheckIn }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Muted size={13}>{overview.mobileDateLabel}</Muted>
        <PageHeader title="Overview" />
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
      <HappeningNow
        happeningNow={overview.happeningNow}
        compact
        onStartCheckIn={onStartCheckIn}
        startingCheckIn={startingCheckIn}
      />
      <UpcomingPreview events={events} />
      <ActivityFeed activity={overview.activity} summary={overview.activitySummary} compact />
    </div>
  );
}

function DesktopOverview({ overview, onStartCheckIn, startingCheckIn }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Overview"
        actions={
          <Button as={Link} to="/admin/events/new" className="no-underline">
            + New event
          </Button>
        }
      />
      <StatGrid stats={overview.stats} />
      <div className="grid grid-cols-5 gap-6">
        <BookingsChart weeklyBookings={overview.weeklyBookings} />
        <HappeningNow
          happeningNow={overview.happeningNow}
          onStartCheckIn={onStartCheckIn}
          startingCheckIn={startingCheckIn}
        />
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
  const { showToast } = useToast();
  const [startingCheckIn, setStartingCheckIn] = useState(false);
  const now = useNow();
  const nowKey = now.toISOString().slice(0, 13);
  const ov = useAsync(() => adminApi.overview(), []);
  const ev = useAsync(() => adminApi.events.list({ now }), [nowKey]);

  const handleStartCheckIn = async (eventId) => {
    if (!adminApi.events?.setCheckIn) return;
    setStartingCheckIn(true);
    try {
      const res = await adminApi.events.setCheckIn(eventId, true);
      const count = res.notifiedUsers || 0;
      showToast({
        message:
          count > 0
            ? `Gate check-in started · Notified ${count} ticket holder${count === 1 ? '' : 's'}`
            : 'Gate check-in started',
      });
      ov.reload();
      ev.reload();
    } catch (err) {
      showToast({ message: err.message || 'Could not start gate check-in', type: 'error' });
    } finally {
      setStartingCheckIn(false);
    }
  };

  if ((ov.loading && !ov.data) || (!isDesktop && ev.loading && !ev.data)) return <OverviewSkeleton />;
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
        onStartCheckIn={handleStartCheckIn}
        startingCheckIn={startingCheckIn}
      />
    );
  }
  return (
    <DesktopOverview
      overview={ov.data}
      onStartCheckIn={handleStartCheckIn}
      startingCheckIn={startingCheckIn}
    />
  );
}

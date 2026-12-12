import { Link } from 'react-router-dom';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { Button, Icon, PageTitle } from '../../ui/index.js';
import { EventsPanel } from '../events/EventsPanel.jsx';

/** Admin Events page (`/admin/events`). */
export function EventsPage() {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  return (
    <div className={isDesktop ? 'flex flex-col gap-5' : 'flex flex-col gap-4'}>
      <div className="flex justify-between items-center md:items-end">
        <PageTitle>Events</PageTitle>
        <Button as={Link} to="/admin/events/new" className="no-underline">
          {isDesktop ? (
            '+ New event'
          ) : (
            <>
              <Icon name="plus" size={18} /> New
            </>
          )}
        </Button>
      </div>
      <EventsPanel />
    </div>
  );
}

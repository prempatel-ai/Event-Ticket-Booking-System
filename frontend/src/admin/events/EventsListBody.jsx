import { EmptyState, ErrorBanner, Table, Th, Thead, Tr } from '../../ui/index.js';
import { TableSkeleton } from '../components/TableSkeleton.jsx';
import { EventCard } from './EventCard.jsx';
import { EventRow } from './EventRow.jsx';

function DesktopTable({ rows, onEdit, onAddSeats, onBookings, onCopy }) {
  return (
    <Table wide caption="Events list">
      <Thead>
        <Tr>
          <Th>Event</Th>
          <Th>Category</Th>
          <Th>Date</Th>
          <Th>Price</Th>
          <Th>Seats</Th>
          <Th>Status</Th>
          <Th align="right">Actions</Th>
        </Tr>
      </Thead>
      <tbody>
        {rows.map((ev) => (
          <EventRow
            key={ev.id}
            event={ev}
            onEdit={() => onEdit(ev.id)}
            onAddSeats={() => onAddSeats(ev)}
            onViewBookings={() => onBookings(ev.id)}
            onCopyCode={() => onCopy(ev.code)}
          />
        ))}
      </tbody>
    </Table>
  );
}

/** Loading/error/empty/table/card body for `EventsPanel`. */
export function EventsListBody(props) {
  const { isDesktop, listState, events, visible, hasFilter, onClear, reloadAll } = props;
  if (listState.loading && !listState.data) return <TableSkeleton rows={5} label="Loading events…" />;
  if (listState.error) return <ErrorBanner message="Couldn't load events." onRetry={reloadAll} />;
  if (events.length === 0) {
    return (
      <EmptyState
        message={hasFilter ? 'No events match your filters.' : 'No events yet.'}
        actionLabel={hasFilter ? 'Clear filters' : '+ New event'}
        onAction={hasFilter ? onClear : undefined}
        to={hasFilter ? undefined : '/admin/events/new'}
      />
    );
  }
  const content = !isDesktop ? (
    <div className="flex flex-col gap-4">
      {visible.map((ev) => (
        <EventCard
          key={ev.id}
          event={ev}
          onEdit={() => props.onEdit(ev.id)}
          onAddSeats={() => props.onAddSeats(ev)}
        />
      ))}
    </div>
  ) : (
    <DesktopTable
      rows={visible}
      onEdit={props.onEdit}
      onAddSeats={props.onAddSeats}
      onBookings={props.onBookings}
      onCopy={props.onCopy}
    />
  );

  return (
    <div className={listState.loading ? 'opacity-60 transition-opacity' : undefined}>
      {content}
    </div>
  );
}

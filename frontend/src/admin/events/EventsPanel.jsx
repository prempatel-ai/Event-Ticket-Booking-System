import { Link } from 'react-router-dom';
import { Button, Card, Icon, Muted, PageTitle, SectionTitle } from '../../ui/index.js';
import { EditEventDrawer } from './EditEventDrawer.jsx';
import { EditEventSheet } from './EditEventSheet.jsx';
import { EventFilters } from './EventFilters.jsx';
import { EventsListBody } from './EventsListBody.jsx';
import { Pagination } from './Pagination.jsx';
import { useEventsPanelState } from './useEventsPanelState.js';

function EventsPageHeader({ isDesktop, onExport }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <PageTitle>Events</PageTitle>
      <div className="flex items-center gap-2.5">
        {isDesktop && (
          <Button variant="ghost" onClick={onExport}>
            Export
          </Button>
        )}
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
    </div>
  );
}

function PanelTop({ onExport }) {
  return (
    <div className="flex justify-between items-center">
      <SectionTitle className="text-20">Events</SectionTitle>
      <Button variant="ghost" onClick={onExport}>
        Export
      </Button>
    </div>
  );
}

function EventEditOverlay({ s }) {
  const EditOverlay = s.isDesktop ? EditEventDrawer : EditEventSheet;
  return (
    <EditOverlay
      open={Boolean(s.editId)}
      event={s.editState.loaded}
      form={s.editState.form}
      errors={s.editState.errors}
      deleteError={s.editState.deleteError}
      saving={s.editState.saving}
      onField={s.editState.onField}
      onSave={s.editState.onSave}
      onDelete={s.editState.onDelete}
      onClose={s.closeEdit}
    />
  );
}

/** Shared Events list panel used on Overview (embedded) and `/admin/events`. */
export function EventsPanel({ embedded = false }) {
  const s = useEventsPanelState();
  const inner = (
    <>
      {embedded && s.isDesktop && <PanelTop onExport={s.onExport} />}
      <EventFilters {...s.filterProps} embedded={embedded} />
      {!s.isDesktop && s.events.length > 0 && (
        <Muted size={13}>
          Showing {s.visible.length} of {s.events.length} events
        </Muted>
      )}
      <EventsListBody {...s.bodyProps} />
      <Pagination {...s.paginationProps} />
      <EventEditOverlay s={s} />
    </>
  );
  const content = s.isDesktop ? (
    <Card>{inner}</Card>
  ) : (
    <div className="flex flex-col gap-4">{inner}</div>
  );
  if (embedded) return content;
  return (
    <div className={s.isDesktop ? 'flex flex-col gap-6' : 'flex flex-col gap-4'}>
      <EventsPageHeader isDesktop={s.isDesktop} onExport={s.onExport} />
      {content}
    </div>
  );
}

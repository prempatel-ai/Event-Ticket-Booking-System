import { Button, Card, Muted, SectionTitle } from '../../ui/index.js';
import { EditEventDrawer } from './EditEventDrawer.jsx';
import { EditEventSheet } from './EditEventSheet.jsx';
import { EventFilters } from './EventFilters.jsx';
import { EventsListBody } from './EventsListBody.jsx';
import { Pagination } from './Pagination.jsx';
import { useEventsPanelState } from './useEventsPanelState.js';

function PanelTop({ embedded, onExport }) {
  return (
    <div className="flex justify-between items-center">
      {embedded ? <SectionTitle className="text-20">Events</SectionTitle> : <span />}
      <Button variant="ghost" onClick={onExport}>
        Export
      </Button>
    </div>
  );
}

/** Shared Events list panel used on Overview (embedded) and `/admin/events`. */
export function EventsPanel({ embedded = false }) {
  const s = useEventsPanelState();
  const EditOverlay = s.isDesktop ? EditEventDrawer : EditEventSheet;
  const inner = (
    <>
      {s.isDesktop && <PanelTop embedded={embedded} onExport={s.onExport} />}
      <EventFilters {...s.filterProps} />
      {!s.isDesktop && s.events.length > 0 && (
        <Muted size={13}>
          Showing {s.visible.length} of {s.events.length} events
        </Muted>
      )}
      <EventsListBody {...s.bodyProps} />
      <Pagination {...s.paginationProps} />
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
    </>
  );
  return s.isDesktop ? <Card>{inner}</Card> : <div className="flex flex-col gap-4">{inner}</div>;
}

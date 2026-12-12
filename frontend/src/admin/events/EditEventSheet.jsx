import { BottomSheet, Button, Icon, Muted } from '../../ui/index.js';
import { EditEventForm } from './EditEventForm.jsx';

function SheetHeader({ name, onClose }) {
  return (
    <>
      <div className="w-10 h-1 rounded bg-field mx-auto mt-2" />
      <div className="flex justify-between items-center px-4 pt-2">
        <div>
          <h2 id="edit-event-sheet-title" className="m-0 text-20 font-bold text-ink">
            Edit event
          </h2>
          <Muted size={13}>{name}</Muted>
        </div>
        <Button variant="ghost" iconOnly aria-label="Close" onClick={onClose}>
          <Icon name="close" size={18} />
        </Button>
      </div>
    </>
  );
}

/** Mobile bottom sheet wrapping `EditEventForm` (`MFormEdit.dc.html` chrome). */
export function EditEventSheet({ open, event, saving, onSave, onClose, ...rest }) {
  if (!event || !rest.form) return null;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      titleId="edit-event-sheet-title"
      className="p-0 flex flex-col"
    >
      <SheetHeader name={event.name} onClose={onClose} />
      <div className="px-4 flex-1 overflow-auto pb-20">
        <EditEventForm event={event} {...rest} />
      </div>
      <div className="flex gap-2.5 py-3 px-4 bg-surface border-0 border-t border-solid border-line">
        <Button variant="ghost" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button loading={saving} onClick={onSave} className="flex-1">
          Save changes
        </Button>
      </div>
    </BottomSheet>
  );
}

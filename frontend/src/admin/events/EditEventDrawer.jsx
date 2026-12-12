import { Button, Drawer, Icon, Muted } from '../../ui/index.js';
import { EditEventForm } from './EditEventForm.jsx';

function DrawerHeader({ name, onClose }) {
  return (
    <div className="flex justify-between items-center py-6 px-7 border-0 border-b border-solid border-line">
      <div>
        <h2 id="edit-event-drawer-title" className="m-0 text-22 font-bold text-ink">
          Edit event
        </h2>
        <Muted>{name}</Muted>
      </div>
      <Button variant="ghost" iconOnly aria-label="Close" onClick={onClose}>
        <Icon name="close" size={18} />
      </Button>
    </div>
  );
}

/** Desktop right-hand drawer wrapping `EditEventForm` (`Form.dc.html` chrome). */
export function EditEventDrawer({ open, event, saving, onSave, onClose, ...rest }) {
  if (!event || !rest.form) return null;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      titleId="edit-event-drawer-title"
      className="p-0 flex flex-col"
    >
      <DrawerHeader name={event.name} onClose={onClose} />
      <div className="px-7 flex-1 overflow-auto">
        <EditEventForm event={event} {...rest} />
      </div>
      <div className="flex justify-end gap-3 py-5 px-7 border-0 border-t border-solid border-line bg-surface">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button loading={saving} onClick={onSave}>
          Save changes
        </Button>
      </div>
    </Drawer>
  );
}

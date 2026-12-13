import { useState } from 'react';
import { Button, ErrorBanner, Modal, Muted } from '../../ui/index.js';

function DeleteConfirmModal({ open, name, deleting, onCancel, onConfirm }) {
  return (
    <Modal open={open} onClose={onCancel} titleId="delete-event-modal-title">
      <div className="p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 id="delete-event-modal-title" className="m-0 text-18 font-bold text-ink">
            Delete {name}?
          </h2>
          <Muted size={14}>
            This action permanently removes the event and cannot be undone.
          </Muted>
        </div>
        <div className="flex justify-end gap-3 pt-1">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            loading={deleting}
            onClick={onConfirm}
            className="!bg-[#D64545] !border-[#D64545] !text-white hover:!bg-[#B3261E]"
          >
            Delete event
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function DangerBox({ name, copy, blocked, apiError, onOpen }) {
  return (
    <>
      <b className="text-14 text-danger-ink">Delete event</b>
      <Muted size={13} className="mt-1 mb-3">
        {copy}
      </Muted>
      {apiError && <ErrorBanner message={apiError} className="mb-3" />}
      <Button
        variant="ghost"
        fullWidth
        disabled={blocked}
        onClick={onOpen}
        className={blocked ? '' : 'text-danger-deep border-danger-edge'}
      >
        Delete {name}
      </Button>
    </>
  );
}

/** Danger panel inside the Edit Event drawer/sheet following D3 (blocked when bookings > 0). */
export function DeleteEventSection({ event, onDelete, apiError }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const blocked = event.bookingsTotal > 0;
  const copy = blocked
    ? `${event.bookingsTotal} bookings exist, so this event can't be deleted.`
    : "No bookings yet. Deleting can't be undone.";
  const onConfirm = async () => {
    setDeleting(true);
    try {
      await onDelete();
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  };
  return (
    <div className="border border-solid border-danger-line rounded-10 p-4 my-4">
      <DangerBox
        name={event.name}
        copy={copy}
        blocked={blocked}
        apiError={apiError}
        onOpen={() => setConfirmOpen(true)}
      />
      <DeleteConfirmModal
        open={confirmOpen}
        name={event.name}
        deleting={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={onConfirm}
      />
    </div>
  );
}

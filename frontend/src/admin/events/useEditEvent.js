import { useEffect, useState } from 'react';
import { ApiError } from '../../api/ApiError.js';
import { adminApi } from '../../api/index.js';
import { buildUpdatePayload, initEditForm } from './eventFormModel.js';
import { runQuickAddSeats } from './QuickAddSeats.js';

function mapErr(err) {
  const out = {};
  for (const [k, msgs] of Object.entries(err.fields || {}))
    out[k] = Array.isArray(msgs) ? msgs[0] : String(msgs);
  return out;
}

function useLoadedEvent(editId, now, onClose) {
  const [state, setState] = useState({ id: '', loaded: null, form: null });
  useEffect(() => {
    if (!editId) return undefined;
    let active = true;
    adminApi.events.get(editId, now).then(
      (ev) => active && setState({ id: editId, loaded: ev, form: initEditForm(ev) }),
      () => active && onClose()
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);
  const active = Boolean(editId) && state.id === editId;
  return {
    loaded: active ? state.loaded : null,
    form: active ? state.form : null,
    setForm: (fn) => setState((p) => ({ ...p, form: fn(p.form) })),
  };
}

async function saveEventChanges({
  loaded,
  form,
  now,
  showToast,
  onSaved,
  onClose,
  setErrors,
  setSaving,
}) {
  const { errors: localErr, payload } = buildUpdatePayload(loaded, form);
  if (localErr) return setErrors(localErr);
  setSaving(true);
  try {
    const updated = await adminApi.events.update(loaded.id, payload, now);
    if (form.seatsTouched && form.seatsToAdd > 0)
      await runQuickAddSeats({
        event: updated,
        api: adminApi,
        showToast,
        onDone: onSaved,
        now,
        amount: form.seatsToAdd,
      });
    onSaved();
    onClose();
  } catch (err) {
    if (err instanceof ApiError && err.code === 'validation_error') setErrors(mapErr(err));
  } finally {
    setSaving(false);
  }
}

/** Manage Edit Event drawer/sheet state, field validation, save, seat addition, and deletion. */
export function useEditEvent({ editId, now, showToast, onClose, onSaved }) {
  const { loaded, form, setForm } = useLoadedEvent(editId, now, onClose);
  const [errors, setErrors] = useState({});
  const [deleteError, setDeleteError] = useState(null);
  const [saving, setSaving] = useState(false);
  const onField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v, seatsTouched: k === 'seatsToAdd' ? true : p.seatsTouched }));
    setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));
  };
  const onSave = () =>
    saveEventChanges({ loaded, form, now, showToast, onSaved, onClose, setErrors, setSaving });
  const onDelete = async () => {
    setDeleteError(null);
    try {
      await adminApi.events.remove(loaded.id);
      showToast({ message: `${loaded.name} deleted` });
      onSaved();
      onClose();
    } catch (err) {
      setDeleteError(err?.message || "Couldn't delete event.");
    }
  };
  return { loaded, form, errors, deleteError, saving, onField, onSave, onDelete };
}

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
    setLoaded: (fn) => setState((p) => ({ ...p, loaded: fn(p.loaded) })),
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
    if (form.seatsTouched && form.seatsToAdd > 0) {
      await runQuickAddSeats({
        event: updated,
        api: adminApi,
        showToast,
        onDone: onSaved,
        now,
        amount: form.seatsToAdd,
      });
    } else {
      showToast({ message: `${updated.name} updated` });
    }
    onSaved();
    onClose();
  } catch (err) {
    if (err instanceof ApiError && err.code === 'validation_error') setErrors(mapErr(err));
    else showToast({ message: err?.message || "Couldn't save changes.", type: 'error' });
  } finally {
    setSaving(false);
  }
}

/** Manage Edit Event drawer/sheet state, field validation, save, seat addition, and deletion. */
export function useEditEvent({ editId, now, showToast, onClose, onSaved }) {
  const { loaded, form, setForm, setLoaded } = useLoadedEvent(editId, now, onClose);
  const [errors, setErrors] = useState({});
  const [deleteError, setDeleteError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const onField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v, seatsTouched: k === 'seatsToAdd' ? true : p.seatsTouched }));
    setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));
  };
  const onSave = () =>
    saveEventChanges({ loaded, form, now, showToast, onSaved, onClose, setErrors, setSaving });
  const onUploadImage = async (file) => {
    if (!loaded) return;
    setUploadingImage(true);
    try {
      const img = await adminApi.events.uploadImage(loaded.id, file);
      setLoaded((ev) => ({ ...ev, images: [...(ev.images || []), img] }));
      showToast({ message: 'Image uploaded' });
      onSaved();
    } catch (err) {
      showToast({ message: err?.message || "Couldn't upload image.", type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };
  const onSetCoverImage = async (imageId) => {
    if (!loaded) return;
    try {
      await adminApi.events.setCoverImage(loaded.id, imageId);
      setLoaded((ev) => ({
        ...ev,
        images: (ev.images || []).map((im) => ({ ...im, is_cover: im.id === imageId })),
      }));
      showToast({ message: 'Cover image updated' });
      onSaved();
    } catch (err) {
      showToast({ message: err?.message || "Couldn't set cover image.", type: 'error' });
    }
  };
  const onDeleteImage = async (imageId) => {
    if (!loaded) return;
    try {
      await adminApi.events.deleteImage(loaded.id, imageId);
      setLoaded((ev) => ({
        ...ev,
        images: (ev.images || []).filter((im) => im.id !== imageId),
      }));
      showToast({ message: 'Image removed' });
      onSaved();
    } catch (err) {
      showToast({ message: err?.message || "Couldn't remove image.", type: 'error' });
    }
  };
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
  return {
    loaded,
    form,
    errors,
    deleteError,
    saving,
    uploadingImage,
    onField,
    onSave,
    onDelete,
    onUploadImage,
    onSetCoverImage,
    onDeleteImage,
  };
}

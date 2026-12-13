import { Badge, Field, FilterChips, Input, Muted, Textarea } from '../../ui/index.js';
import { CATEGORIES } from './constants.js';
import { DeleteEventSection } from './DeleteEventSection.jsx';
import { LocationFields, MediaAndSeats, ScheduleAndPriceFields } from './EditEventFields.jsx';

function CodeReadOnly({ code }) {
  return (
    <div className="mt-4">
      <div className="text-13 font-bold mb-1.5 text-ink">Event code</div>
      <div className="flex items-center justify-between gap-3 min-h-11 px-3.5 border border-solid border-line rounded-10 bg-canvas-alt">
        <b className="tracking-wider">{code}</b>
        <Badge tone="ps">Generated</Badge>
      </div>
      <Muted size={13} className="mt-1.5">
        Generated automatically. It cannot be changed.
      </Muted>
    </div>
  );
}

/** Shared Edit Event form rendered inside desktop Drawer or mobile BottomSheet (`MFormEdit.dc.html`). */
export function EditEventForm({
  event,
  form,
  errors,
  deleteError,
  uploadingImage,
  onField,
  onDelete,
  onUploadImage,
  onSetCoverImage,
  onDeleteImage,
}) {
  return (
    <div>
      <Field label="Event name" htmlFor="edit-name" error={errors.name}>
        <Input
          id="edit-name"
          value={form.name}
          onChange={(e) => onField('name', e.target.value)}
          aria-invalid={Boolean(errors.name)}
        />
      </Field>
      <CodeReadOnly code={event.code} />
      <div className="mt-4">
        <div className="text-13 font-bold mb-2 text-ink">Category</div>
        <FilterChips
          label="Category"
          variant="pills"
          options={CATEGORIES}
          value={form.category}
          onChange={(v) => onField('category', v)}
          className="flex-wrap"
        />
      </div>
      <LocationFields form={form} errors={errors} onField={onField} />
      <Field label="Description" htmlFor="edit-description" error={errors.description}>
        <Textarea
          id="edit-description"
          rows={3}
          value={form.description || ''}
          onChange={(e) => onField('description', e.target.value)}
        />
      </Field>
      <Field
        label="Gates"
        htmlFor="edit-gates"
        hint="Comma-separated gates used for live gate check-in."
      >
        <Input
          id="edit-gates"
          value={form.gates || 'Gate A, Gate B, Gate C'}
          onChange={(e) => onField('gates', e.target.value)}
          placeholder="Gate A, Gate B, Gate C"
        />
      </Field>
      <ScheduleAndPriceFields
        form={form}
        errors={errors}
        seatsLeft={event.seatsLeft}
        onField={onField}
      />
      <MediaAndSeats
        event={event}
        seatsToAdd={form.seatsToAdd}
        uploadingImage={uploadingImage}
        onField={onField}
        onUploadImage={onUploadImage}
        onSetCoverImage={onSetCoverImage}
        onDeleteImage={onDeleteImage}
      />
      <DeleteEventSection event={event} onDelete={onDelete} apiError={deleteError} />
    </div>
  );
}

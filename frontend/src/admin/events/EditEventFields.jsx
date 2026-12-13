import { useRef } from 'react';
import { apiUrl } from '../../api/http.js';
import { Badge, Button, Field, Input, Muted, Select, Stepper } from '../../ui/index.js';
import { INDIAN_STATES } from './constants.js';

const STATE_OPTIONS = INDIAN_STATES.map((s) => ({ value: s, label: s }));

/** Venue, city, and state fields for `EditEventForm`. */
export function LocationFields({ form, errors, onField }) {
  return (
    <>
      <Field label="Venue" htmlFor="edit-venue" error={errors.venue}>
        <Input
          id="edit-venue"
          value={form.venue}
          onChange={(e) => onField('venue', e.target.value)}
          aria-invalid={Boolean(errors.venue)}
        />
      </Field>
      <Field label="Street address" htmlFor="edit-street" error={errors.streetAddress}>
        <Input
          id="edit-street"
          value={form.streetAddress || ''}
          onChange={(e) => onField('streetAddress', e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City" htmlFor="edit-city" error={errors.city}>
          <Input
            id="edit-city"
            value={form.city}
            onChange={(e) => onField('city', e.target.value)}
          />
        </Field>
        <Field label="State" htmlFor="edit-state" error={errors.state}>
          <Select
            id="edit-state"
            options={STATE_OPTIONS}
            value={form.state}
            onChange={(e) => onField('state', e.target.value)}
          />
        </Field>
      </div>
    </>
  );
}

/** Date, time, price, and read-only seats fields for `EditEventForm`. */
export function ScheduleAndPriceFields({ form, errors, seatsLeft, onField }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor="edit-date" error={errors.date || errors.startsAt}>
          <Input
            id="edit-date"
            value={form.date}
            onChange={(e) => onField('date', e.target.value)}
            aria-invalid={Boolean(errors.date || errors.startsAt)}
          />
        </Field>
        <Field label="Time" htmlFor="edit-time" error={errors.time}>
          <Input
            id="edit-time"
            value={form.time}
            onChange={(e) => onField('time', e.target.value)}
            aria-invalid={Boolean(errors.time)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Price (₹)" htmlFor="edit-price" error={errors.ticket_price}>
          <Input
            id="edit-price"
            type="number"
            value={form.price}
            onChange={(e) => onField('price', e.target.value)}
            aria-invalid={Boolean(errors.ticket_price)}
          />
        </Field>
        <Field label="Seats available" htmlFor="edit-seats">
          <Input id="edit-seats" value={String(seatsLeft)} readOnly />
        </Field>
      </div>
    </>
  );
}

function EventImagesSection({ event, uploadingImage, onUploadImage, onSetCoverImage, onDeleteImage }) {
  const inputRef = useRef(null);
  const images = event.images || [];
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file && onUploadImage) onUploadImage(file);
    e.target.value = '';
  };

  return (
    <div className="mt-5 border border-solid border-line rounded-12 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <b className="text-14 text-ink">Event images</b>
          <Muted size={12}>JPG, PNG or WebP · max 5 MB ({images.length}/6)</Muted>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFile}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={uploadingImage}
          disabled={images.length >= 6}
          onClick={() => inputRef.current?.click()}
          className="whitespace-nowrap shrink-0"
        >
          Upload image
        </Button>
      </div>
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {images.map((img) => (
            <div key={img.id} className="relative rounded-8 overflow-hidden border border-solid border-line bg-canvas-alt">
              <img src={apiUrl(img.url)} alt={event.name} className="w-full h-24 object-cover block" />
              <div className="flex items-center justify-between gap-2 px-2 py-1.5 bg-surface border-0 border-t border-solid border-line-soft">
                {img.is_cover ? (
                  <Badge tone="ok" className="shrink-0">Cover</Badge>
                ) : (
                  <Button
                    type="button"
                    variant="plain"
                    size="sm"
                    onClick={() => onSetCoverImage?.(img.id)}
                    className="whitespace-nowrap shrink-0 text-12 px-1"
                  >
                    Set cover
                  </Button>
                )}
                <Button
                  type="button"
                  variant="plain"
                  size="sm"
                  onClick={() => onDeleteImage?.(img.id)}
                  className="whitespace-nowrap shrink-0 text-12 text-muted hover:text-danger-deep px-1"
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Event image uploader and Add seats stepper box for `EditEventForm`. */
export function MediaAndSeats({
  event,
  seatsToAdd,
  uploadingImage,
  onField,
  onUploadImage,
  onSetCoverImage,
  onDeleteImage,
}) {
  return (
    <>
      <Muted size={13} className="mt-2">
        Existing bookings keep the price they paid.
      </Muted>
      <EventImagesSection
        event={event}
        uploadingImage={uploadingImage}
        onUploadImage={onUploadImage}
        onSetCoverImage={onSetCoverImage}
        onDeleteImage={onDeleteImage}
      />
      <div className="bg-brand-soft rounded-12 p-4 mt-4">
        <div className="flex justify-between items-center mb-2.5">
          <b className="text-14">Add seats</b>
          <Muted size={13}>
            {event.seatsLeft} → {event.seatsLeft + seatsToAdd}
          </Muted>
        </div>
        <Stepper
          value={seatsToAdd}
          onChange={(n) => onField('seatsToAdd', n)}
          min={1}
          inputWidthClass="flex-1"
        />
      </div>
    </>
  );
}

import { Field, Icon, Input, Muted, Select, Stepper } from '../../ui/index.js';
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
      <Field label="Street address" htmlFor="edit-street" error={errors.streetAddress}>
        <Input
          id="edit-street"
          value={form.streetAddress || ''}
          onChange={(e) => onField('streetAddress', e.target.value)}
        />
      </Field>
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
      <Field label="Street address" htmlFor="edit-street" error={errors.streetAddress}>
        <Input
          id="edit-street"
          value={form.streetAddress || ''}
          onChange={(e) => onField('streetAddress', e.target.value)}
        />
      </Field>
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

/** Static media/lineup row and Add seats stepper box for `EditEventForm`. */
export function MediaAndSeats({ event, seatsToAdd, onField }) {
  return (
    <>
      <Muted size={13} className="mt-2">
        Existing bookings keep the price they paid.
      </Muted>
      <div className="flex items-center gap-3 mt-5 border border-solid border-line rounded-12 py-3.5 px-4 min-h-11">
        <div className="flex-1">
          <b className="text-14">Cover image and lineup</b>
          <Muted size={13}>
            {event.coverImage} · {event.performerCount} performers
          </Muted>
        </div>
        <span className="text-subtle">
          <Icon name="chevronRight" size={18} />
        </span>
      </div>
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

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { parseEventDate, parseEventTime } from '../events/eventFormModel.js';
import { DatePickerField } from '../events/DatePickerField.jsx';
import { CATEGORIES, INDIAN_STATES } from '../events/constants.js';
import {
  Button,
  Card,
  Field,
  FilterChips,
  Icon,
  Input,
  Muted,
  Select,
  Textarea,
  useToast,
} from '../../ui/index.js';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ROLES = [
  { value: 'headliner', label: 'Headliner' },
  { value: 'opening_act', label: 'Opening act' },
  { value: 'guest', label: 'Special guest' },
  { value: 'host', label: 'Host' },
  { value: 'speaker', label: 'Speaker' },
  { value: 'performer', label: 'Performer' },
];
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function makeCode(name, suffix) {
  const words = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(/[A-Za-z0-9]+/g);
  const prefix = !words?.length
    ? 'EV'
    : words.length > 1
      ? `${words[0][0]}${words[1][0]}`
      : words[0].slice(0, 2).padEnd(2, 'X');
  return `${prefix.toUpperCase()}-${suffix}`;
}

function newSuffix() {
  return Array.from(
    { length: 4 },
    () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  ).join('');
}

function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url]
  );
  return url;
}

function Section({ title, subtitle, children, className = '' }) {
  return (
    <section
      className={`box-border rounded-12 border border-solid border-line bg-surface p-4 md:p-6 ${className}`}
    >
      <h2 className="m-0 text-18 font-semibold tracking-tight-03 text-ink">{title}</h2>
      {subtitle && (
        <Muted size={13} className="mt-1">
          {subtitle}
        </Muted>
      )}
      {children}
    </section>
  );
}

function CodePreview({ code, error }) {
  return (
    <div className="mt-4">
      <div className="text-13 font-bold mb-1.5 text-ink">Event code</div>
      <div className="flex items-center justify-between gap-3 min-h-11 px-3.5 border border-solid border-line rounded-10 bg-canvas-alt">
        <b className="tracking-wider">{code}</b>
        <span className="inline-flex rounded-6 bg-chip px-2 py-1 text-12 font-semibold text-badge-ink">
          Generated
        </span>
      </div>
      <Muted size={13} className="mt-1.5">
        Created automatically and always unique.
      </Muted>
      {error && (
        <div role="alert" className="mt-1.5 text-13 font-semibold text-danger-deep">
          {error}
        </div>
      )}
    </div>
  );
}

function ImageTile({ image, index, cover, onCover, onRemove }) {
  const src = useObjectUrl(image);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-10 border border-solid border-line bg-brand-tint">
      <img
        src={src}
        alt={image.name || `Event image ${index + 1}`}
        className="h-full w-full object-cover"
      />
      {cover && (
        <span className="absolute left-2 top-2 rounded-6 bg-brand px-2 py-1 text-11 font-semibold text-white">
          Cover
        </span>
      )}
      {!cover && (
        <button
          type="button"
          onClick={onCover}
          className="absolute left-2 top-2 rounded-6 bg-white/95 px-2 py-1 text-11 font-semibold text-ink-2"
        >
          Make cover
        </button>
      )}
      <button
        type="button"
        aria-label={`Remove ${image.name || `image ${index + 1}`}`}
        onClick={onRemove}
        className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-8 border-0 bg-white/95 text-ink-2"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

// A single lineup editor maps directly to the standalone card in the supplied artboard.
// eslint-disable-next-line max-lines-per-function
function PerformerCard({ performer, index, onChange, onRemove, canRemove }) {
  const photoUrl = useObjectUrl(performer.photo);
  return (
    <div className="mt-3 rounded-12 border border-solid border-line p-3.5 md:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex shrink-0 cursor-pointer flex-col items-center gap-1 text-12 text-brand-ink">
          {photoUrl ? (
            <img src={photoUrl} alt="" className="h-16 w-16 rounded-12 object-cover" />
          ) : (
            <span className="grid h-16 w-16 place-items-center rounded-12 bg-brand-tint text-16 font-semibold text-ink-2">
              {performer.name.trim().slice(0, 2).toUpperCase() || '＋'}
            </span>
          )}
          Add photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => onChange('photo', e.target.files?.[0] ?? null)}
          />
        </label>
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_170px_44px]">
          <Field label="Name" htmlFor={`performer-${index}`}>
            <Input
              id={`performer-${index}`}
              value={performer.name}
              maxLength={150}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="Performer name"
            />
          </Field>
          <Field label="Role" htmlFor={`performer-role-${index}`}>
            <Select
              id={`performer-role-${index}`}
              value={performer.role}
              onChange={(e) => onChange('role', e.target.value)}
              options={ROLES}
            />
          </Field>
          {canRemove && (
            <Button
              variant="ghost"
              iconOnly
              aria-label={`Remove ${performer.name || 'performer'}`}
              className="self-end"
              onClick={onRemove}
            >
              <Icon name="close" size={16} />
            </Button>
          )}
        </div>
      </div>
      <Field label="Short description" htmlFor={`performer-bio-${index}`} className="mt-3">
        <Textarea
          id={`performer-bio-${index}`}
          rows={2}
          maxLength={160}
          value={performer.shortDescription}
          onChange={(e) => onChange('shortDescription', e.target.value)}
          placeholder="A short introduction for guests"
        />
      </Field>
      <Muted size={12} className="mt-1 text-right">
        {performer.shortDescription.length} / 160
      </Muted>
    </div>
  );
}

// Keep the preview's content together so every field change is reflected in one place.
// eslint-disable-next-line max-lines-per-function
function EventPreview({ form, code, images, coverIndex, performers }) {
  const cover = images[coverIndex];
  const coverUrl = useObjectUrl(cover);
  const category = CATEGORIES.find((item) => item.value === form.category)?.label ?? 'Event';
  const location = [form.city, form.state].filter(Boolean).join(', ');
  return (
    <Card
      padding="none"
      as="aside"
      aria-label="Preview"
      className="overflow-hidden md:sticky md:top-6"
    >
      <div className="grid h-[170px] place-items-center bg-chip text-13 text-muted">
        {coverUrl ? (
          <img src={coverUrl} alt="Event cover preview" className="h-full w-full object-cover" />
        ) : (
          'Cover preview'
        )}
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-6 bg-chip px-2 py-1 text-12 font-semibold text-badge-ink">
            {category}
          </span>
          <Muted size={12}>{code}</Muted>
        </div>
        <h2 className="mt-2 text-22 font-semibold tracking-tight-03 text-ink">
          {form.name || 'Your event name'}
        </h2>
        <Muted size={13} className="mt-1">
          {[form.date, form.time, location].filter(Boolean).join(' · ') || 'Date · Time · City'}
        </Muted>
        {performers.length > 0 && (
          <div className="mt-3 text-14 text-ink-2">
            {performers
              .map((p) => p.name)
              .filter(Boolean)
              .join(', ') || `${performers.length} performers`}
          </div>
        )}
        <div className="mt-4 flex justify-between border-0 border-t border-solid border-line-soft pt-4 text-14">
          <b className="text-ink">₹{form.price || '0'}</b>
          <span className="text-muted">{form.seats || '0'} seats</span>
        </div>
      </div>
    </Card>
  );
}

function validate(form, performers) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter an event name.';
  if (form.name.trim().length > 200) errors.name = 'Use 200 characters or fewer.';
  if (!CATEGORIES.some((item) => item.value === form.category))
    errors.category = 'Choose a category.';
  if (form.description.length > 500) errors.description = 'Use 500 characters or fewer.';
  const date = parseEventDate(form.date);
  if (!date) errors.date = 'Enter a date like 20 Dec 2026.';
  const time = parseEventTime(form.time);
  if (!time) errors.time = 'Enter a time like 8:00 PM.';
  if (!form.venue.trim()) errors.venue = 'Enter a venue.';
  if (form.venue.trim().length > 200) errors.venue = 'Use 200 characters or fewer.';
  if (form.streetAddress.length > 200) errors.streetAddress = 'Use 200 characters or fewer.';
  if (form.city.length > 100) errors.city = 'Use 100 characters or fewer.';
  if (form.state.length > 100) errors.state = 'Use 100 characters or fewer.';
  const price = Number(form.price);
  if (
    !form.price ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Math.round(price * 100) !== price * 100
  )
    errors.price = 'Enter a valid price with up to 2 decimal places.';
  const seats = Number(form.seats);
  if (!form.seats || !Number.isInteger(seats) || seats < 1 || seats > 1000000)
    errors.seats = 'Enter a whole number from 1 to 1,000,000.';
  if (performers.some((person) => !person.name.trim()))
    errors.performers = 'Enter a name for each lineup performer or remove the empty row.';
  return errors;
}

const INITIAL_FORM = {
  name: '',
  category: 'concert',
  description: '',
  date: '',
  time: '',
  venue: '',
  streetAddress: '',
  city: '',
  state: '',
  price: '',
  seats: '',
};

/** New event creation form matching the desktop and mobile Part 2 artboards. */
// eslint-disable-next-line max-lines-per-function
export function NewEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [suffix] = useState(newSuffix);
  const [images, setImages] = useState([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [performers, setPerformers] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [imageError, setImageError] = useState('');
  const code = makeCode(form.name, suffix);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const addImages = (files) => {
    setImageError('');
    const accepted = [];
    for (const file of files) {
      if (!IMAGE_TYPES.includes(file.type)) {
        setImageError('Choose JPG, PNG or WebP images.');
        continue;
      }
      if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
        setImageError('Each image must be smaller than 5 MB.');
        continue;
      }
      accepted.push(file);
    }
    setImages((current) => [...current, ...accepted].slice(0, 6));
  };

  const updatePerformer = (index, key, value) =>
    setPerformers((current) =>
      current.map((person, i) => (i === index ? { ...person, [key]: value } : person))
    );

  // eslint-disable-next-line max-lines-per-function
  const saveEvent = async (isDraft) => {
    const nextErrors = validate(form, performers);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document.getElementById(Object.keys(nextErrors)[0])?.focus();
      return;
    }
    const date = parseEventDate(form.date);
    const time = parseEventTime(form.time);
    const startsAt = new Date(
      Date.UTC(date.year, date.month, date.day, time.hours, time.minutes)
    ).toISOString();
    setSaving(true);
    try {
      await adminApi.events.create({
        code,
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim(),
        venue: form.venue.trim(),
        streetAddress: form.streetAddress.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        startsAt,
        price: Number(form.price),
        seats: Number(form.seats),
        isDraft,
        coverImage: images[coverIndex]?.name ?? images[0]?.name ?? '',
        performerCount: performers.filter((person) => person.name.trim()).length,
        images: images.map((image, index) => ({
          file: image,
          name: image.name,
          contentType: image.type,
          sizeBytes: image.size,
          isCover: index === coverIndex,
        })),
        lineup: performers.map((person) => ({
          name: person.name.trim(),
          role: person.role,
          shortDescription: person.shortDescription.trim(),
          photo: person.photo,
        })),
      });
      showToast({ message: isDraft ? 'Draft saved' : `${form.name.trim()} published` });
      navigate('/admin/events');
    } catch (error) {
      if (error?.fields) {
        const mapped = {};
        for (const [key, messages] of Object.entries(error.fields)) {
          const field =
            { ticket_price: 'price', seats_available: 'seats', starts_at: 'date' }[key] ?? key;
          mapped[field] = Array.isArray(messages) ? messages[0] : String(messages);
        }
        setErrors(mapped);
        document.getElementById(Object.keys(mapped)[0])?.focus();
      } else {
        showToast({ message: error?.message || 'Could not save this event.' });
      }
    } finally {
      setSaving(false);
    }
  };

  const close = () => navigate('/admin/events');
  const actions = (
    <>
      <Button variant="ghost" onClick={close}>
        Cancel
      </Button>
      <Button variant="ghost" loading={saving} onClick={() => saveEvent(true)}>
        Save draft
      </Button>
      <Button loading={saving} onClick={() => saveEvent(false)}>
        Publish event
      </Button>
    </>
  );

  return (
    <div className="flex flex-col gap-6 pb-32 md:pb-0">
      <div className="hidden items-center justify-end gap-3 md:flex">{actions}</div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title="Basics" subtitle="What guests see first.">
            <Field label="Event name" htmlFor="name" error={errors.name}>
              <Input
                id="name"
                maxLength={200}
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Give your event a name"
              />
            </Field>
            <CodePreview code={code} error={errors.code} />
            <div className="mt-4">
              <div className="mb-2 text-13 font-bold text-ink">Category</div>
              <FilterChips
                label="Category"
                variant="pills"
                options={CATEGORIES}
                value={form.category}
                onChange={(value) => update('category', value)}
                className="flex-wrap"
              />
              {errors.category && (
                <div className="mt-1.5 text-13 font-semibold text-danger-deep">
                  {errors.category}
                </div>
              )}
            </div>
            <Field label="Description" htmlFor="description" error={errors.description}>
              <Textarea
                id="description"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Tell guests what to expect"
              />
            </Field>
            <Muted size={13} className="mt-1 text-right">
              {form.description.length} / 500
            </Muted>
          </Section>

          <Section title="Date and location" subtitle="Bookings close once the event starts.">
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <DatePickerField
                value={form.date}
                onChange={(value) => update('date', value)}
                error={errors.date}
              />
              <Field label="Start time" htmlFor="time" error={errors.time}>
                <Input
                  id="time"
                  value={form.time}
                  onChange={(e) => update('time', e.target.value)}
                  placeholder="8:00 PM"
                />
              </Field>
              <Field label="Venue" htmlFor="venue" error={errors.venue}>
                <Input
                  id="venue"
                  maxLength={200}
                  value={form.venue}
                  onChange={(e) => update('venue', e.target.value)}
                  placeholder="Venue name"
                />
              </Field>
              <Field label="Street address" htmlFor="streetAddress" error={errors.streetAddress}>
                <Input
                  id="streetAddress"
                  maxLength={200}
                  value={form.streetAddress}
                  onChange={(e) => update('streetAddress', e.target.value)}
                  placeholder="Street address"
                />
              </Field>
              <Field label="City" htmlFor="city" error={errors.city}>
                <Input
                  id="city"
                  maxLength={100}
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  placeholder="City"
                />
              </Field>
              <Field label="State" htmlFor="state" error={errors.state}>
                <Select
                  id="state"
                  value={form.state}
                  onChange={(e) => update('state', e.target.value)}
                >
                  <option value="">Select a state</option>
                  {INDIAN_STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Section>

          <Section
            title="Tickets"
            subtitle="Guests see this exact price, with no extra fees added at checkout."
          >
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Field label="Ticket price (₹)" htmlFor="price" error={errors.price}>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => update('price', e.target.value)}
                  placeholder="899"
                />
              </Field>
              <Field label="Seats available" htmlFor="seats" error={errors.seats}>
                <Input
                  id="seats"
                  type="number"
                  min="1"
                  max="1000000"
                  step="1"
                  value={form.seats}
                  onChange={(e) => update('seats', e.target.value)}
                  placeholder="250"
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Event images"
            subtitle="Add up to 6 photos. Guests see them on the event page."
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {images.map((image, index) => (
                <ImageTile
                  key={`${image.name}-${image.size}-${index}`}
                  image={image}
                  index={index}
                  cover={index === coverIndex}
                  onCover={() => setCoverIndex(index)}
                  onRemove={() => {
                    setImages((current) => current.filter((_, i) => i !== index));
                    setCoverIndex((current) =>
                      current === index ? 0 : current > index ? current - 1 : current
                    );
                  }}
                />
              ))}
              {images.length < 6 && (
                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-10 border border-dashed border-field bg-canvas-alt text-14 font-semibold text-ink-2">
                  <Icon name="plus" size={20} /> Add images
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addImages(Array.from(e.target.files ?? []).slice(0, 6 - images.length));
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>
            <Muted size={13} className="mt-3">
              {images.length} of 6 · JPG, PNG or WebP · up to 5 MB each. The first image is the
              cover; choose another to change the cover.
            </Muted>
            {imageError && (
              <div role="alert" className="mt-2 text-13 font-semibold text-danger-deep">
                {imageError}
              </div>
            )}
          </Section>

          <Section
            title="Gates"
            subtitle="Optional. Define entry gates used later in Gate check-in."
          >
            <Field
              label="Entry gates"
              htmlFor="new-event-gates"
              hint="Comma-separated gate names (e.g. Gate A, Gate B, Gate C)."
            >
              <Input
                id="new-event-gates"
                value={form.gates || ''}
                onChange={(e) => updateForm('gates', e.target.value)}
                placeholder="Gate A, Gate B, Gate C"
              />
            </Field>
          </Section>

          <Section
            title="Lineup"
            subtitle="Optional. Add each performer with a photo and a short description."
          >
            {performers.map((performer, index) => (
              <PerformerCard
                key={index}
                performer={performer}
                index={index}
                onChange={(key, value) => updatePerformer(index, key, value)}
                onRemove={() => setPerformers((current) => current.filter((_, i) => i !== index))}
                canRemove
              />
            ))}
            <Button
              variant="ghost"
              className="mt-4"
              onClick={() =>
                setPerformers((current) => [
                  ...current,
                  { name: '', role: 'performer', shortDescription: '', photo: null },
                ])
              }
            >
              <Icon name="plus" size={18} /> Add performer
            </Button>
            {errors.performers && (
              <div role="alert" className="mt-2 text-13 font-semibold text-danger-deep">
                {errors.performers}
              </div>
            )}
          </Section>
        </div>
        <div className="hidden md:block">
          <EventPreview
            form={form}
            code={code}
            images={images}
            coverIndex={coverIndex}
            performers={performers}
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[68px] z-20 flex gap-2 border-0 border-t border-solid border-line bg-surface p-3 shadow-nav md:hidden">
        <Button variant="ghost" fullWidth loading={saving} onClick={() => saveEvent(true)}>
          Save draft
        </Button>
        <Button fullWidth loading={saving} onClick={() => saveEvent(false)}>
          Publish
        </Button>
      </div>
    </div>
  );
}

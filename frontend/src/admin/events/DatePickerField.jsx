import { useEffect, useRef, useState } from 'react';
import { Calendar, Field, Input } from '../../ui/index.js';
import { parseEventDate } from './eventFormModel.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function selectedDate(value) {
  const date = parseEventDate(value);
  return date ? new Date(date.year, date.month, date.day) : undefined;
}

function formatDate(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function useOutsideClose(open, onClose, containerRef) {
  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open, onClose, containerRef]);
}

function CalendarPopup({ selected, onSelect, onClose }) {
  return (
    <div
      role="dialog"
      aria-label="Choose event date"
      className="absolute left-0 top-[calc(100%+8px)] z-40 w-[348px] max-w-[calc(100vw-32px)] rounded-12 border border-solid border-line bg-surface shadow-nav"
    >
      <Calendar
        mode="single"
        selected={selected}
        onSelect={(date) => {
          if (!date) return;
          onSelect(formatDate(date));
          onClose();
        }}
        defaultMonth={selected ?? new Date()}
        startMonth={new Date(1930, 0)}
        endMonth={new Date(2030, 11)}
      />
    </div>
  );
}

/** Date text field with an accessible dropdown calendar. */
export function DatePickerField({ id = 'date', value, onChange, error }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const selected = selectedDate(value);
  const close = () => setOpen(false);
  useOutsideClose(open, close, containerRef);

  return (
    <Field label="Date" htmlFor={id} error={error}>
      <div ref={containerRef} className="relative">
        <Input
          id={id}
          leadingIcon="calendar"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Select event date"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
            if (event.key === 'Enter' || event.key === ' ') setOpen(true);
          }}
        />
        {open && <CalendarPopup selected={selected} onSelect={onChange} onClose={close} />}
      </div>
    </Field>
  );
}

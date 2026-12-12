import { forwardRef, useRef } from 'react';
import { cx, layoutClass, SEG_ITEM_BASE } from '../lib/cx.js';
import { nextRadioIndex } from '../lib/focusTrap.js';

function SegmentedItem({ opt, active, onClick, onKeyDown, setRef }) {
  return (
    <button
      ref={setRef}
      type="button"
      role="radio"
      aria-checked={active}
      tabIndex={active ? 0 : -1}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cx(
        SEG_ITEM_BASE,
        active ? 'bg-surface text-ink shadow-seg' : 'bg-transparent text-muted'
      )}
    >
      {opt.label}
    </button>
  );
}

/** Segmented radiogroup control with wrapping arrow/Home/End keyboard navigation. */
export const Segmented = forwardRef(function Segmented(
  { options, value, onChange, label, className, ...rest },
  ref
) {
  const itemRefs = useRef([]);
  const handleKey = (e, idx) => {
    const nextIdx = nextRadioIndex(e.key, idx, options.length);
    if (nextIdx === -1) return;
    e.preventDefault();
    itemRefs.current[nextIdx]?.focus();
    onChange(options[nextIdx].value);
  };
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cx('inline-flex p-1 rounded-10 bg-chip gap-1', layoutClass(className))}
      {...rest}
    >
      {options.map((opt, idx) => (
        <SegmentedItem
          key={opt.value}
          opt={opt}
          active={opt.value === value}
          onClick={() => onChange(opt.value)}
          onKeyDown={(e) => handleKey(e, idx)}
          setRef={(el) => {
            itemRefs.current[idx] = el;
          }}
        />
      ))}
    </div>
  );
});

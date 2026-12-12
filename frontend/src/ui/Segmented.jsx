import { forwardRef, useRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

const ITEM_BASE =
  'inline-flex items-center min-h-9 px-4.5 border-0 rounded-10 text-14 font-semibold font-sans cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

function nextIndexForKey(key, index, count) {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return -1;
}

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
        ITEM_BASE,
        active ? 'bg-surface text-ink shadow-seg' : 'bg-transparent text-muted'
      )}
    >
      {opt.label}
    </button>
  );
}

/**
 * Segmented control with radiogroup semantics and arrow/Home/End keyboard navigation.
 * @param {{ options: Array<{ value: string, label: string }>, value: string, onChange: (val: string) => void, label: string, className?: string }} props
 */
export const Segmented = forwardRef(function Segmented(props, ref) {
  const { options, value, onChange, label, className, ...rest } = props;
  const itemRefs = useRef([]);
  const handleKey = (e, idx) => {
    const nextIdx = nextIndexForKey(e.key, idx, options.length);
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

import { useState } from 'react';
import { cx } from '../lib/cx.js';
import { Button } from './Button.jsx';
import { Input } from './Input.jsx';

const clampVal = (n, min, max) => Math.min(max, Math.max(min, n));
const parseFinal = (draft, value, min, max) => {
  const n = draft === null || draft === '' ? value : Number(draft);
  return clampVal(Number.isFinite(n) ? n : min, min, max);
};

/**
 * Numeric stepper with Fewer (−), numeric input, and More (+) controls.
 * @param {{ value: number, onChange: (n: number) => void, min?: number, max?: number, step?: number, label?: string, inputWidthClass?: string, className?: string }} props
 */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99999,
  step = 1,
  label = 'Seats to add',
  inputWidthClass = 'w-20',
  className,
}) {
  const [draft, setDraft] = useState(null);
  const bump = (d) => {
    setDraft(null);
    onChange(clampVal(value + d, min, max));
  };
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <Button variant="ghost" iconOnly aria-label="Fewer" onClick={() => bump(-step)}>
        −
      </Button>
      <Input
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D+/g, '');
          setDraft(digits);
          if (digits !== '') onChange(Number(digits));
        }}
        onBlur={() => {
          onChange(parseFinal(draft, value, min, max));
          setDraft(null);
        }}
        className={cx('text-center', inputWidthClass)}
      />
      <Button variant="ghost" iconOnly aria-label="More" onClick={() => bump(step)}>
        +
      </Button>
    </div>
  );
}

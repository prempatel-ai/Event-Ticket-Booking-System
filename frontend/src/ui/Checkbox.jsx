import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';

/**
 * Accessible checkbox control with label styled to EventHub tokens.
 * @param {{ label: string, checked: boolean, onChange: (checked: boolean) => void, className?: string }} props
 */
export const Checkbox = forwardRef(function Checkbox(
  { label, checked, onChange, className, ...rest },
  ref
) {
  return (
    <label className={cx('inline-flex items-center gap-2 text-13 text-ink cursor-pointer select-none', layoutClass(className))}>
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded-4 border border-line-strong text-brand focus:ring-2 focus:ring-brand"
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
});

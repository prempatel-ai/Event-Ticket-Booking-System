import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';
import { CONTROL_CLASS, useFieldProps } from './Field.jsx';

/**
 * Multiline textarea matching EventHub `.in` control tokens with vertical resize.
 * @param {{ rows?: number, className?: string }} props
 */
export const Textarea = forwardRef(function Textarea({ rows = 3, className, ...rest }, ref) {
  const field = useFieldProps();
  return (
    <textarea
      ref={ref}
      rows={rows}
      id={rest.id ?? field?.id}
      aria-describedby={rest['aria-describedby'] ?? field?.describedBy}
      aria-invalid={rest['aria-invalid'] ?? (field?.hasError ? 'true' : undefined)}
      className={cx(
        CONTROL_CLASS,
        'min-h-0 p-3 resize-y',
        field?.hasError && 'border-danger',
        layoutClass(className)
      )}
      {...rest}
    />
  );
});

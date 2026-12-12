import { forwardRef } from 'react';
import { controlClasses } from '../lib/cx.js';
import { CONTROL_CLASS, useFieldProps } from './Field.jsx';

/**
 * Native select dropdown matching EventHub `.in` control tokens.
 * @param {{ options?: Array<{ value: string, label: string }>, className?: string, children?: React.ReactNode }} props
 */
export const Select = forwardRef(function Select({ options, className, children, ...rest }, ref) {
  const field = useFieldProps();
  return (
    <select
      ref={ref}
      id={rest.id ?? field?.id}
      aria-describedby={rest['aria-describedby'] ?? field?.describedBy}
      aria-invalid={rest['aria-invalid'] ?? (field?.hasError ? 'true' : undefined)}
      className={controlClasses(CONTROL_CLASS, { hasError: field?.hasError, className })}
      {...rest}
    >
      {options
        ? options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  );
});

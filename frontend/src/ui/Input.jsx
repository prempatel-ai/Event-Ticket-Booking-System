import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';
import { CONTROL_CLASS, useFieldProps } from './Field.jsx';
import { Icon } from './Icon.jsx';

/**
 * Text input control matching EventHub `.in` field styles, with optional leading icon.
 * @param {{ leadingIcon?: string, className?: string }} props
 */
export const Input = forwardRef(function Input({ leadingIcon, className, ...rest }, ref) {
  const field = useFieldProps();
  const control = (
    <input
      ref={ref}
      id={rest.id ?? field?.id}
      aria-describedby={rest['aria-describedby'] ?? field?.describedBy}
      aria-invalid={rest['aria-invalid'] ?? (field?.hasError ? 'true' : undefined)}
      className={cx(
        CONTROL_CLASS,
        field?.hasError && 'border-danger',
        leadingIcon && 'pl-[42px]',
        layoutClass(className)
      )}
      {...rest}
    />
  );
  if (!leadingIcon) return control;
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-3 text-subtle">
        <Icon name={leadingIcon} size={20} />
      </span>
      {control}
    </div>
  );
});

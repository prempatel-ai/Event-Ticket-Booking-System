import { forwardRef } from 'react';
import { controlClasses, cx } from '../lib/cx.js';
import { CONTROL_CLASS, useFieldProps } from './Field.jsx';
import { Icon } from './Icon.jsx';

/**
 * Text input control matching EventHub `.in` field styles, with optional leading icon.
 * @param {{ leadingIcon?: string, className?: string }} props
 */
export const Input = forwardRef(function Input(
  { leadingIcon, size = 'default', className, ...rest },
  ref
) {
  const field = useFieldProps();
  const control = (
    <input
      ref={ref}
      id={rest.id ?? field?.id}
      aria-describedby={rest['aria-describedby'] ?? field?.describedBy}
      aria-invalid={rest['aria-invalid'] ?? (field?.hasError ? 'true' : undefined)}
      className={controlClasses(CONTROL_CLASS, {
        hasError: field?.hasError,
        extra: cx(size === 'sm' && 'min-h-10', leadingIcon && 'pl-[42px]'),
        className,
      })}
      {...rest}
    />
  );
  if (!leadingIcon) return control;
  return (
    <div className="relative">
      <span className={cx('pointer-events-none absolute left-3.5 text-subtle', size === 'sm' ? 'top-2.5' : 'top-3')}>
        <Icon name={leadingIcon} size={20} />
      </span>
      {control}
    </div>
  );
});

import { forwardRef } from 'react';
import { controlClasses, cx, layoutClass } from '../lib/cx.js';
import { CONTROL_CLASS, useFieldProps } from './Field.jsx';
import { Icon } from './Icon.jsx';

/**
 * Text input control matching EventHub `.in` field styles, with optional leading icon.
 * @param {{ leadingIcon?: string, className?: string }} props
 */
export const Input = forwardRef(function Input(
  { leadingIcon, size = 'default', bare = false, className, ...rest },
  ref
) {
  const field = useFieldProps();
  if (bare) {
    return (
      <input
        ref={ref}
        id={rest.id ?? field?.id}
        className={cx('w-full bg-transparent border-0 p-0 font-sans text-13 text-ink placeholder:text-muted focus:outline-none', layoutClass(className))}
        {...rest}
      />
    );
  }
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

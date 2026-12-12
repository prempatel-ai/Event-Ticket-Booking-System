import { forwardRef } from 'react';
import { cx, layoutClass } from '../lib/cx.js';
import { Icon } from './Icon.jsx';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-10 text-14 font-bold font-sans box-border cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';
const VARIANTS = {
  primary: 'border-0 bg-brand text-surface shadow-brand',
  ghost: 'border border-field bg-surface text-ink shadow-none',
};
const SIZES = { default: 'min-h-control px-5.5', sm: 'min-h-9 px-3.5' };
const ICON_ONLY = { default: 'w-control h-control px-0', sm: 'w-9 h-9 px-0' };
const DISABLED = 'bg-chip text-subtle border-line cursor-not-allowed shadow-none';

function getClasses({ variant, size, iconOnly, fullWidth, isDisabled, className }) {
  return cx(
    BASE,
    VARIANTS[variant],
    iconOnly ? ICON_ONLY[size] : SIZES[size],
    fullWidth && 'w-full',
    isDisabled && DISABLED,
    layoutClass(className)
  );
}

/**
 * Primary or ghost action button matching the EventHub button tokens.
 * @param {{ variant?: 'primary'|'ghost', size?: 'default'|'sm', fullWidth?: boolean, iconOnly?: boolean, loading?: boolean, icon?: string, as?: React.ElementType, className?: string }} props
 */
export const Button = forwardRef(function Button(props, ref) {
  const {
    variant = 'primary',
    size = 'default',
    fullWidth = false,
    iconOnly = false,
    loading = false,
    disabled = false,
    icon,
    as: Component = 'button',
    type,
    className,
    children,
    ...rest
  } = props;
  const isDisabled = disabled || loading;
  if (iconOnly && !rest['aria-label'] && !rest['aria-labelledby'] && !rest.title && !children) {
    console.warn('Button with iconOnly requires an accessible name (aria-label).');
  }
  const classes = getClasses({ variant, size, iconOnly, fullWidth, isDisabled, className });
  const compProps = Component === 'button' ? { type: type ?? 'button', disabled: isDisabled } : {};
  return (
    <Component
      ref={ref}
      className={classes}
      aria-busy={loading || undefined}
      {...compProps}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 18 : 20} />}
      {children}
    </Component>
  );
});

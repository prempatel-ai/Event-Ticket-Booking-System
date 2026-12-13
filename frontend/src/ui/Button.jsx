import { forwardRef } from 'react';
import { buttonClasses, cx } from '../lib/cx.js';
import { Icon } from './Icon.jsx';

/** Primary, ghost, or plain action button matching EventHub tokens. */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'default',
    fullWidth,
    iconOnly,
    circle,
    loading,
    disabled,
    icon,
    iconSize,
    as: Component = 'button',
    type,
    className,
    children,
    ...rest
  },
  ref
) {
  const isDisabled = Boolean(disabled || loading);
  if (iconOnly && !rest['aria-label'] && !rest['aria-labelledby'] && !rest.title && !children) {
    console.warn('Button with iconOnly requires an accessible name (aria-label).');
  }
  const classes = cx(buttonClasses({ variant, size, iconOnly, fullWidth, isDisabled, className }), circle && 'rounded-full');
  const compProps = Component === 'button' ? { type: type ?? 'button', disabled: isDisabled } : {};
  return (
    <Component ref={ref} className={classes} aria-busy={loading || undefined} {...compProps} {...rest}>
      {icon && <Icon name={icon} size={iconSize ?? (size === 'sm' ? 18 : 20)} />}
      {children}
    </Component>
  );
});

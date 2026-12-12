const DISALLOWED = /^(?:[a-z-]+:)*(?:bg-|text-|rounded|shadow|border|font-|p[xytrbl]?-|min-h-|h-)/;

const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-10 text-14 font-bold font-sans box-border cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';
const BTN_VARIANTS = {
  primary: 'border-0 bg-brand text-surface shadow-brand',
  ghost: 'border border-solid border-field bg-surface text-ink shadow-none',
  plain: 'border-0 bg-transparent text-ink-2 shadow-none',
};
const BTN_SIZES = { default: 'min-h-control px-5.5', sm: 'min-h-9 px-3.5' };
const BTN_ICON_ONLY = { default: 'w-control h-control px-0', sm: 'w-9 h-9 px-0' };
const BTN_DISABLED = 'bg-chip text-subtle border-line cursor-not-allowed shadow-none';
export const SEG_ITEM_BASE =
  'inline-flex items-center min-h-9 px-4.5 border-0 rounded-10 text-14 font-semibold font-sans cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

/** Joins truthy class name strings and nested arrays. */
export function cx(...parts) {
  return parts.flat().filter(Boolean).join(' ');
}

/** Keeps layout/margin/flex classes while dropping variant restyling overrides. */
export function layoutClass(className) {
  if (!className) return '';
  return className
    .split(/\s+/)
    .filter((token) => token && !DISALLOWED.test(token))
    .join(' ');
}

/** Computes class string for Button primitive from variant/size/state props. */
export function buttonClasses({ variant, size, iconOnly, fullWidth, isDisabled, className }) {
  return cx(
    BTN_BASE,
    BTN_VARIANTS[variant],
    iconOnly ? BTN_ICON_ONLY[size] : BTN_SIZES[size],
    fullWidth && 'w-full',
    isDisabled && BTN_DISABLED,
    layoutClass(className)
  );
}

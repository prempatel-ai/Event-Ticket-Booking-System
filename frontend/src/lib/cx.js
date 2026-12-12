const DISALLOWED = /^(?:[a-z-]+:)*(?:bg-|text-|rounded|shadow|border|font-|p[xytrbl]?-|min-h-|h-)/;

const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-8 text-14 font-semibold font-sans box-border cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';
const BTN_VARIANTS = {
  primary:
    'border border-solid border-brand-ink bg-brand text-surface shadow-nav hover:bg-brand-ink',
  ghost: 'border border-solid border-field bg-surface text-ink shadow-none hover:bg-canvas-alt',
  plain: 'border-0 bg-transparent text-ink-2 shadow-none hover:text-ink',
};
const BTN_SIZES = { default: 'min-h-10 px-4', sm: 'min-h-8 px-3 text-13' };
const BTN_ICON_ONLY = { default: 'w-control h-control px-0', sm: 'w-9 h-9 px-0' };
const BTN_DISABLED = 'bg-chip text-subtle border-line cursor-not-allowed shadow-none';
export const SEG_ITEM_BASE =
  'inline-flex items-center min-h-9 px-4.5 border-0 rounded-10 text-14 font-semibold font-sans cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';
export const CHART_TOOLTIP_CLS =
  'pointer-events-none absolute z-10 bg-surface border border-solid border-line rounded-8 shadow-nav px-3 py-1.5 text-12 whitespace-nowrap';
export const SIDEBAR_RAIL_CLS =
  'hidden md:block absolute top-0 -right-1.5 bottom-0 w-3 bg-transparent border-0 cursor-ew-resize hover:bg-brand-soft/60 transition-colors';
export const MENU_POPOVER_CLS =
  'absolute right-0 mt-1 w-44 bg-surface border border-solid border-line rounded-10 shadow-hairline py-1 z-30';
export const MENU_ITEM_CLS =
  'w-full text-left bg-transparent border-0 px-3.5 py-2 text-14 text-ink hover:bg-canvas-alt cursor-pointer';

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

const CHIP_UNDERLINE =
  'flex items-center gap-2 py-3 px-0 bg-transparent border-0 border-b-2 border-solid font-semibold text-14 cursor-pointer -mb-px';
const CHIP_PILL =
  'flex-none flex items-center gap-1.5 h-9 px-3.5 rounded-10 border border-solid font-semibold text-14 cursor-pointer';

/** Computes class string for FilterChips item (`underline` or `pills`). */
export function filterChipClasses(variant, on) {
  if (variant === 'underline') {
    return cx(CHIP_UNDERLINE, on ? 'border-brand text-ink' : 'border-transparent text-muted');
  }
  return cx(
    CHIP_PILL,
    on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-field bg-surface text-ink-2'
  );
}

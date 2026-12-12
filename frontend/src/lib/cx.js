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
export const AVATAR_MENU_CLS =
  'absolute right-0 mt-2 w-60 bg-surface border border-solid border-line rounded-12 shadow-seg p-1.5 z-50';
export const AVATAR_BTN_CLS =
  'rounded-full border-0 bg-transparent p-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
export const AVATAR_ITEM_CLS =
  'relative w-full flex items-center justify-between px-3 py-2 rounded-8 text-14 font-medium bg-transparent border border-solid cursor-pointer transition-colors';

/** Computes class string for an AvatarDropdown menu item with left indicator bar on hover/active. */
export function avatarItemClasses(danger, active) {
  if (danger) {
    return cx(AVATAR_ITEM_CLS, 'border-transparent text-danger-deep hover:bg-danger-soft');
  }
  return cx(
    AVATAR_ITEM_CLS,
    active
      ? 'bg-canvas-alt border-line text-ink font-semibold shadow-row-active'
      : 'border-transparent text-ink-2 hover:bg-canvas-alt hover:text-ink'
  );
}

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

/** Computes control class string, applying w-full unless className already sets a w-* width. */
export function controlClasses(base, { hasError = false, extra = '', className = '' } = {}) {
  const layout = layoutClass(className);
  const hasWidth = layout.split(/\s+/).some((token) => /^(?:[a-z-]+:)*w-/.test(token));
  return cx(base, !hasWidth && 'w-full', extra, hasError && 'border-danger', layout);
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

export const CALENDAR_TRIGGER_CLS =
  'inline-flex h-10 items-center justify-between gap-1 rounded-12 border border-solid border-line bg-canvas-alt px-3 text-15 font-semibold text-ink hover:bg-chip focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
export const CALENDAR_ITEM_CLS =
  'block w-full rounded-8 px-3 py-1.5 text-left text-14 text-ink-2 hover:bg-canvas-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
export const CALENDAR_ITEM_ACTIVE_CLS = 'bg-brand-soft font-semibold text-brand-ink';
export const CALENDAR_PANEL_CLS =
  'absolute left-0 top-full z-50 mt-1.5 max-h-56 w-full overflow-auto rounded-12 border border-solid border-line bg-surface p-1 shadow-seg';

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

const DISALLOWED = /^(?:[a-z-]+:)*(?:bg-|text-|rounded|shadow|border|font-|p[xytrbl]?-|min-h-|h-)/;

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

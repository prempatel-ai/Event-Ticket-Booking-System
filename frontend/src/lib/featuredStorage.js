const EVENT_NAME = 'eventhub:featured';
const STORAGE_KEY = 'eventhub.featured_events';

/** Read raw serialized featured event IDs from localStorage. */
export function readFeaturedRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY) || '[]';
  } catch {
    return '[]';
  }
}

/** Parse raw featured JSON into string IDs. */
export function parseFeatured(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** Read featured event IDs from localStorage. */
export function readFeatured() {
  return parseFeatured(readFeaturedRaw());
}

/** Persist featured event IDs and notify same-tab subscribers. */
export function writeFeatured(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

/** Subscribe to same-tab and cross-tab featured updates. */
export function subscribeFeatured(onChange) {
  window.addEventListener(EVENT_NAME, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT_NAME, onChange);
    window.removeEventListener('storage', onChange);
  };
}

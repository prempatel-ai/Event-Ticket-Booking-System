const EVENT_NAME = 'eventhub:wishlist';

function storageKey(userId) {
  return `eventhub.wishlist.${userId || 'anon'}`;
}

/** Read raw serialized wishlist JSON for the given user from localStorage. */
export function readWishlistRaw(userId) {
  try {
    return localStorage.getItem(storageKey(userId)) || '[]';
  } catch {
    return '[]';
  }
}

/** Parse raw wishlist JSON into numeric event IDs. */
export function parseWishlist(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
  } catch {
    return [];
  }
}

/** Read saved event IDs for the given user from localStorage. */
export function readWishlist(userId) {
  return parseWishlist(readWishlistRaw(userId));
}

/** Persist saved event IDs and notify same-tab subscribers. */
export function writeWishlist(userId, ids) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

/** Subscribe to same-tab and cross-tab wishlist updates. */
export function subscribeWishlist(onChange) {
  window.addEventListener(EVENT_NAME, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT_NAME, onChange);
    window.removeEventListener('storage', onChange);
  };
}

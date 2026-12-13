export const SESSION_KEY = 'eventhub.session';
const LEGACY_TOKEN_KEY = 'eventhub_access_token';
const LEGACY_USER_KEY = 'eventhub_user';

/** Read the persisted auth session from localStorage, or null when absent/invalid. */
export function readSession() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.access !== 'string' || !parsed.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Persist { access, refresh, user } to localStorage under eventhub.session. */
export function writeSession(session) {
  if (typeof localStorage === 'undefined' || !session) return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/** Remove the persisted auth session from localStorage. */
export function clearSession() {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
}

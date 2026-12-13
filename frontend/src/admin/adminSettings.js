const SETTINGS_KEY = 'eventhub_admin_settings_v1';
const SETTINGS_EVENT = 'eventhub:admin-settings';

export const DEFAULT_ADMIN_SETTINGS = {
  defaultGate: 'B',
  defaultScanMode: 'scan',
  notifyBookings: true,
  notifyCancellations: true,
  notifyEvents: true,
};

export function loadAdminSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_ADMIN_SETTINGS, ...JSON.parse(raw) } : DEFAULT_ADMIN_SETTINGS;
  } catch {
    return DEFAULT_ADMIN_SETTINGS;
  }
}

export function saveAdminSettings(next) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    /* ignore storage errors */
  }
}

export function resetAdminSettings() {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    /* ignore storage errors */
  }
  return DEFAULT_ADMIN_SETTINGS;
}

export function subscribeAdminSettings(callback) {
  window.addEventListener(SETTINGS_EVENT, callback);
  return () => window.removeEventListener(SETTINGS_EVENT, callback);
}

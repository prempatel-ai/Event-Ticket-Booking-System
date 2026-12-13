export const CITY_STORAGE_KEY = 'eventhub.city';

/** Read the selected city preference from localStorage. */
export function readStoredCity() {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(CITY_STORAGE_KEY) || '';
}

/** Persist or clear the selected city preference in localStorage. */
export function writeStoredCity(city) {
  if (typeof localStorage === 'undefined') return;
  if (city) localStorage.setItem(CITY_STORAGE_KEY, city);
  else localStorage.removeItem(CITY_STORAGE_KEY);
}

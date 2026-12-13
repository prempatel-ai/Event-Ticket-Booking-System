/** Create a reactive localStorage-backed list store with same-tab and cross-tab sync. */
export function createListStore({ eventName, parseItem }) {
  const readRaw = (storageKey) => {
    try {
      return localStorage.getItem(storageKey) || '[]';
    } catch {
      return '[]';
    }
  };

  const parse = (raw) => {
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(parseItem).filter((v) => v !== null && v !== undefined);
    } catch {
      return [];
    }
  };

  const read = (storageKey) => parse(readRaw(storageKey));

  const write = (storageKey, items) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(eventName));
  };

  const subscribe = (onChange) => {
    window.addEventListener(eventName, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(eventName, onChange);
      window.removeEventListener('storage', onChange);
    };
  };

  return { readRaw, parse, read, write, subscribe };
}

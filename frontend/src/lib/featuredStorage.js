import { createListStore } from './listStorage.js';

const STORAGE_KEY = 'eventhub.featured_events';
const store = createListStore({
  eventName: 'eventhub:featured',
  parseItem: (v) => {
    const s = String(v);
    return s || null;
  },
});

/** Read raw serialized featured event IDs from localStorage. */
export const readFeaturedRaw = () => store.readRaw(STORAGE_KEY);

/** Parse raw featured JSON into string IDs. */
export const parseFeatured = store.parse;

/** Read featured event IDs from localStorage. */
export const readFeatured = () => store.read(STORAGE_KEY);

/** Persist featured event IDs and notify same-tab subscribers. */
export const writeFeatured = (ids) => store.write(STORAGE_KEY, ids);

/** Subscribe to same-tab and cross-tab featured updates. */
export const subscribeFeatured = store.subscribe;

import { createListStore } from '../../lib/listStorage.js';

const store = createListStore({
  eventName: 'eventhub:wishlist',
  parseItem: (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  },
});

const storageKey = (userId) => `eventhub.wishlist.${userId || 'anon'}`;

/** Read raw serialized wishlist JSON for the given user from localStorage. */
export const readWishlistRaw = (userId) => store.readRaw(storageKey(userId));

/** Parse raw wishlist JSON into numeric event IDs. */
export const parseWishlist = store.parse;

/** Read saved event IDs for the given user from localStorage. */
export const readWishlist = (userId) => store.read(storageKey(userId));

/** Persist saved event IDs and notify same-tab subscribers. */
export const writeWishlist = (userId, ids) => store.write(storageKey(userId), ids);

/** Subscribe to same-tab and cross-tab wishlist updates. */
export const subscribeWishlist = store.subscribe;

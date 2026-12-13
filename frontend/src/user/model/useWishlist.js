import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { parseWishlist, readWishlist, readWishlistRaw, subscribeWishlist, writeWishlist } from './wishlistStorage.js';

/** Reactive per-user wishlist hook backed by localStorage. */
export function useWishlist() {
  const { user } = useAuth();
  const userId = user?.id ?? 'anon';
  const raw = useSyncExternalStore(subscribeWishlist, () => readWishlistRaw(userId));
  const ids = useMemo(() => parseWishlist(raw), [raw]);

  const toggle = useCallback(
    (eventId) => {
      const id = Number(eventId);
      const current = readWishlist(userId);
      const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
      writeWishlist(userId, next);
    },
    [userId]
  );

  const has = useCallback((eventId) => ids.includes(Number(eventId)), [ids]);

  return { ids, count: ids.length, has, toggle };
}

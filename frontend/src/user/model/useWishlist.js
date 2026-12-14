import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { parseWishlist, readWishlist, readWishlistRaw, subscribeWishlist, writeWishlist } from './wishlistStorage.js';

/** Reactive per-user wishlist hook backed by localStorage (empty when logged out). */
export function useWishlist() {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated && user?.id ? user.id : null;
  const raw = useSyncExternalStore(subscribeWishlist, () => (userId ? readWishlistRaw(userId) : '[]'));
  const ids = useMemo(() => (userId ? parseWishlist(raw) : []), [userId, raw]);

  const toggle = useCallback(
    (eventId) => {
      if (!userId) return false;
      const id = Number(eventId);
      const current = readWishlist(userId);
      const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
      writeWishlist(userId, next);
      return true;
    },
    [userId]
  );

  const has = useCallback((eventId) => Boolean(userId) && ids.includes(Number(eventId)), [userId, ids]);

  return { ids, count: ids.length, has, toggle };
}

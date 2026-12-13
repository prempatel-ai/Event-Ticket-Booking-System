import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '../../lib/useAsync.js';
import { EmptyState, ErrorBanner, PageTitle } from '../../ui/index.js';
import { listEvents } from '../api/userApi.js';
import { EventGrid } from '../components/EventGrid.jsx';
import { EventGridSkeleton } from '../components/skeletons/EventGridSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';
import { useWishlist } from '../model/useWishlist.js';

/** Protected Wishlist page showing events saved by the signed-in user. */
export function WishlistPage() {
  const navigate = useNavigate();
  const { ids } = useWishlist();
  const { data, loading, error, reload } = useAsync(() => listEvents({ includePast: true }), []);

  const savedEvents = useMemo(() => {
    const idSet = new Set(ids);
    return (data ?? []).filter((ev) => idSet.has(ev.id));
  }, [data, ids]);

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-5">
        <PageTitle className="text-30">Wishlist</PageTitle>
        {loading && <EventGridSkeleton count={4} />}
        {error && <ErrorBanner message={error.message || 'Could not load saved events.'} onRetry={reload} />}
        {!loading && !error && savedEvents.length === 0 && (
          <EmptyState
            message="No saved events yet. Tap the heart icon on any event to save it here."
            actionLabel="Browse events"
            onAction={() => navigate('/')}
          />
        )}
        {!loading && !error && savedEvents.length > 0 && <EventGrid events={savedEvents} />}
      </div>
    </UserLayout>
  );
}

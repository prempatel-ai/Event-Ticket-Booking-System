import { SkeletonGroup } from '../../../ui/index.js';
import { EventCardSkeleton } from './EventCardSkeleton.jsx';

/** Responsive skeleton grid matching EventGrid. */
export function EventGridSkeleton({ count = 6 }) {
  return (
    <SkeletonGroup label="Loading events">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, idx) => (
          <EventCardSkeleton key={idx} />
        ))}
      </div>
    </SkeletonGroup>
  );
}

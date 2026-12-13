import { Skeleton, SkeletonGroup } from '../../../ui/index.js';
import { EventCardSkeleton } from './EventCardSkeleton.jsx';

/** Responsive 4-column AirHome skeleton grid matching HomePage and EventGrid. */
export function EventGridSkeleton({ count = 8 }) {
  return (
    <SkeletonGroup label="Loading events">
      <div className="space-y-5">
        <Skeleton className="h-7 w-48 rounded-8" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: count }, (_, idx) => (
            <EventCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}

import { Skeleton, SkeletonGroup } from '../../../ui/index.js';
import { EventCardSkeleton } from './EventCardSkeleton.jsx';

/** Responsive AirHome skeleton grid matching EventGrid (2 cols mobile, 4 cols desktop). */
export function EventGridSkeleton({ count = 8 }) {
  return (
    <SkeletonGroup label="Loading events">
      <div className="space-y-4 sm:space-y-5">
        <Skeleton className="h-6 sm:h-7 w-44 sm:w-48 rounded-8" />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
          {Array.from({ length: count }, (_, idx) => (
            <EventCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}

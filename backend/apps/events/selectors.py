"""Read-only database selectors for querying events."""

from django.db.models import QuerySet

from apps.common.clock import Clock
from apps.events.models import Event


def upcoming_events(clock: Clock, include_past: bool = False) -> QuerySet[Event]:
    """Return events ordered by starts_at then id.

    Upcoming means strictly after `clock.now()` (`starts_at > now`).
    """
    queryset = Event.objects.all()
    if not include_past:
        queryset = queryset.filter(starts_at__gt=clock.now())
    return queryset.order_by("starts_at", "id")

"""Read-only database selectors for querying events."""

from collections.abc import Mapping
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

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


def search_events(params: Mapping[str, Any], clock: Clock) -> QuerySet[Event]:
    """Filter upcoming (or all) events according to validated search parameters."""
    queryset = upcoming_events(clock, include_past=params.get("include_past", False))
    if "name" in params:
        queryset = queryset.filter(name__icontains=params["name"])
    if "venue" in params:
        queryset = queryset.filter(venue__icontains=params["venue"])
    if "category" in params:
        queryset = queryset.filter(category=params["category"])
    if "date_from" in params:
        start = datetime.combine(params["date_from"], time.min, tzinfo=UTC)
        queryset = queryset.filter(starts_at__gte=start)
    if "date_to" in params and params["date_to"] < date.max:
        end = datetime.combine(params["date_to"] + timedelta(days=1), time.min, tzinfo=UTC)
        queryset = queryset.filter(starts_at__lt=end)
    if "min_price" in params:
        queryset = queryset.filter(ticket_price__gte=params["min_price"])
    if "max_price" in params:
        queryset = queryset.filter(ticket_price__lte=params["max_price"])
    return queryset

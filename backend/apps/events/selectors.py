"""Read-only database selectors for querying events."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from django.db.models import Q, QuerySet

from apps.common.clock import Clock
from apps.common.exceptions import EventNotFound
from apps.events.constants import is_valid_pk
from apps.events.models import Event


@dataclass(frozen=True)
class FilterRule:
    """Declarative mapping from a validated query parameter to a Django Q builder."""

    param: str
    build_q: Callable[[Any], Q]


def _utc_day_start(day: date) -> datetime:
    """Return 00:00:00 UTC for the given calendar date."""
    return datetime.combine(day, time.min, tzinfo=UTC)


def _date_to_q(value: date) -> Q:
    """Build an exclusive upper-bound Q for the whole UTC day."""
    if value == date.max:
        return Q()
    return Q(starts_at__lt=_utc_day_start(value + timedelta(days=1)))


FILTER_RULES: tuple[FilterRule, ...] = (
    FilterRule("name", lambda value: Q(name__icontains=value)),
    FilterRule("venue", lambda value: Q(venue__icontains=value)),
    FilterRule("category", lambda value: Q(category=value)),
    FilterRule("date_from", lambda value: Q(starts_at__gte=_utc_day_start(value))),
    FilterRule("date_to", _date_to_q),
    FilterRule("min_price", lambda value: Q(ticket_price__gte=value)),
    FilterRule("max_price", lambda value: Q(ticket_price__lte=value)),
)


def get_event(pk: int) -> Event:
    """Return the Event with the given primary key or raise EventNotFound."""
    if not is_valid_pk(pk):
        raise EventNotFound()
    try:
        return Event.objects.get(pk=pk)
    except Event.DoesNotExist as exc:
        raise EventNotFound() from exc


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
    for rule in FILTER_RULES:
        if rule.param in params:
            queryset = queryset.filter(rule.build_q(params[rule.param]))
    return queryset

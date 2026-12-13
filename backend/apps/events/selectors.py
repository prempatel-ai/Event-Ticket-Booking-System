"""Read-only database selectors for querying events."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from django.db.models import Prefetch, Q, QuerySet

from apps.common.clock import Clock
from apps.common.exceptions import EventImageNotFound, EventNotFound, EventPerformerNotFound
from apps.events.constants import is_valid_pk
from apps.events.models import Event, EventImage, EventPerformer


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


def _q_filter(value: str) -> Q:
    """Match a search query across event name, venue, or city (case-insensitive)."""
    return Q(name__icontains=value) | Q(venue__icontains=value) | Q(city__icontains=value)


FILTER_RULES: tuple[FilterRule, ...] = (
    FilterRule("name", lambda value: Q(name__icontains=value)),
    FilterRule("venue", lambda value: Q(venue__icontains=value)),
    FilterRule("city", lambda value: Q(city__iexact=value)),
    FilterRule("q", _q_filter),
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


def get_event_with_lineup(pk: int) -> Event:
    """Return the Event with lineup performers prefetched (deferring binary photo bytes)."""
    if not is_valid_pk(pk):
        raise EventNotFound()
    lineup_qs = EventPerformer.objects.defer("photo_data").order_by("sort_order", "id")
    try:
        return Event.objects.prefetch_related(Prefetch("lineup", queryset=lineup_qs)).get(pk=pk)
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


def event_images_for_event(event_id: int) -> QuerySet[EventImage]:
    """Return ordered EventImage metadata rows for an event, deferring binary bytes."""
    get_event(event_id)
    return EventImage.objects.filter(event_id=event_id).defer("data")


def get_event_image(event_id: int, image_id: int) -> EventImage:
    """Return a single EventImage belonging to event_id or raise NotFound."""
    get_event(event_id)
    if not is_valid_pk(image_id):
        raise EventImageNotFound()
    image = EventImage.objects.filter(pk=image_id, event_id=event_id).first()
    if image is None:
        raise EventImageNotFound()
    return image


def event_lineup_for_event(event_id: int) -> QuerySet[EventPerformer]:
    """Return ordered EventPerformer rows for an event, deferring binary photos."""
    get_event(event_id)
    return EventPerformer.objects.filter(event_id=event_id).defer("photo_data")


def get_event_performer(event_id: int, performer_id: int) -> EventPerformer:
    """Return a single EventPerformer belonging to event_id or raise NotFound."""
    get_event(event_id)
    if not is_valid_pk(performer_id):
        raise EventPerformerNotFound()
    performer = EventPerformer.objects.filter(pk=performer_id, event_id=event_id).first()
    if performer is None:
        raise EventPerformerNotFound()
    return performer


def get_event_performer_photo(event_id: int, performer_id: int) -> EventPerformer:
    """Return a performer that has a stored photo or raise EventPerformerNotFound."""
    performer = get_event_performer(event_id, performer_id)
    if performer.photo_data is None or not performer.photo_content_type:
        raise EventPerformerNotFound()
    return performer

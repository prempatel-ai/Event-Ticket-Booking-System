"""Tests for upcoming_events selector and clock boundary semantics."""

from datetime import timedelta

import pytest
from django.db.models import QuerySet

from apps.common.exceptions import EventNotFound
from apps.events.selectors import get_event, upcoming_events
from tests.factories import make_event, make_past_event


@pytest.mark.django_db
def test_upcoming_events_excludes_started_and_includes_future(fixed_clock) -> None:
    """Default upcoming_events returns only events strictly in the future."""
    past = make_past_event(code="PAST-1")
    future = make_event(code="FUT-1", starts_at=fixed_clock.now() + timedelta(hours=1))

    ids = list(upcoming_events(fixed_clock).values_list("id", flat=True))
    assert future.id in ids
    assert past.id not in ids


@pytest.mark.django_db
def test_event_starting_exactly_now_is_excluded(fixed_clock) -> None:
    """An event with starts_at == now is treated as started and excluded."""
    at_now = make_event(code="NOW-1", starts_at=fixed_clock.now())
    ids = list(upcoming_events(fixed_clock).values_list("id", flat=True))
    assert at_now.id not in ids


@pytest.mark.django_db
def test_event_starting_one_microsecond_after_now_is_included(fixed_clock) -> None:
    """An event starting one microsecond after now is included."""
    soon = make_event(code="SOON-1", starts_at=fixed_clock.now() + timedelta(microseconds=1))
    ids = list(upcoming_events(fixed_clock).values_list("id", flat=True))
    assert soon.id in ids


@pytest.mark.django_db
def test_include_past_returns_started_and_future(fixed_clock) -> None:
    """include_past=True returns past, exact-now, and future events."""
    past = make_past_event(code="PAST-1")
    at_now = make_event(code="NOW-1", starts_at=fixed_clock.now())
    future = make_event(code="FUT-1", starts_at=fixed_clock.now() + timedelta(days=2))

    ids = list(upcoming_events(fixed_clock, include_past=True).values_list("id", flat=True))
    assert ids == [past.id, at_now.id, future.id]


@pytest.mark.django_db
def test_results_ordered_by_starts_at_then_id(fixed_clock) -> None:
    """Events with identical starts_at are ordered ascending by primary key id."""
    same_time = fixed_clock.now() + timedelta(days=2)
    later = make_event(code="LATER", starts_at=same_time + timedelta(hours=1))
    first = make_event(code="TIE-1", starts_at=same_time)
    second = make_event(code="TIE-2", starts_at=same_time)

    ids = list(upcoming_events(fixed_clock).values_list("id", flat=True))
    assert ids == [first.id, second.id, later.id]


@pytest.mark.django_db
def test_selector_returns_queryset_not_list(fixed_clock) -> None:
    """upcoming_events returns a Django QuerySet so search can compose filters."""
    result = upcoming_events(fixed_clock)
    assert isinstance(result, QuerySet)


@pytest.mark.django_db
def test_get_event_returns_event() -> None:
    """get_event returns the matching Event when pk exists."""
    created = make_event(code="GET-1")
    fetched = get_event(created.id)
    assert fetched == created


@pytest.mark.django_db
def test_get_event_raises_event_not_found() -> None:
    """get_event raises EventNotFound when pk does not exist."""
    with pytest.raises(EventNotFound):
        get_event(999_999_999)

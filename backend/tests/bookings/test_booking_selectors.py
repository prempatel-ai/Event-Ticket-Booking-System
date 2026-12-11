"""Tests for booking selectors."""

from datetime import timedelta

import pytest
from apps.bookings.selectors import bookings_for_user
from django.db.models import QuerySet

from apps.bookings.constants import Status
from tests.factories import make_booking, make_event, make_user


@pytest.mark.django_db
def test_returns_only_the_users_bookings(fixed_clock) -> None:
    """bookings_for_user returns only bookings belonging to the given user."""
    alice = make_user()
    bob = make_user()
    alice_booking = make_booking(user=alice)
    make_booking(user=bob)

    assert list(bookings_for_user(alice)) == [alice_booking]


@pytest.mark.django_db
def test_orders_newest_first_then_by_id_descending(fixed_clock) -> None:
    """Results sort by booked_at descending with id descending tie-breaker."""
    user = make_user()
    t1 = fixed_clock.now()
    t2 = t1 + timedelta(hours=2)

    oldest = make_booking(user=user, booked_at=t1)
    tie_first = make_booking(user=user, booked_at=t2)
    tie_second = make_booking(user=user, booked_at=t2)

    ids = list(bookings_for_user(user).values_list("id", flat=True))
    assert ids == [tie_second.id, tie_first.id, oldest.id]


@pytest.mark.django_db
def test_includes_cancelled_bookings(fixed_clock) -> None:
    """Selector includes both confirmed and cancelled bookings."""
    user = make_user()
    confirmed = make_booking(user=user, status=Status.CONFIRMED, booked_at=fixed_clock.now())
    cancelled = make_booking(
        user=user, status=Status.CANCELLED, booked_at=fixed_clock.now() + timedelta(minutes=5)
    )

    assert list(bookings_for_user(user)) == [cancelled, confirmed]


@pytest.mark.django_db
def test_event_is_preloaded(fixed_clock, django_assert_num_queries) -> None:
    """Accessing booking.event.name issues 0 extra queries due to select_related."""
    user = make_user()
    event = make_event(name="Preloaded Concert")
    make_booking(user=user, event=event)

    items = list(bookings_for_user(user))
    with django_assert_num_queries(0):
        assert items[0].event.name == "Preloaded Concert"


@pytest.mark.django_db
def test_returns_queryset(fixed_clock) -> None:
    """bookings_for_user returns a Django QuerySet."""
    user = make_user()
    assert isinstance(bookings_for_user(user), QuerySet)


@pytest.mark.django_db
def test_user_with_no_bookings_gets_empty_queryset() -> None:
    """Users without bookings receive an empty QuerySet."""
    user = make_user()
    assert list(bookings_for_user(user)) == []

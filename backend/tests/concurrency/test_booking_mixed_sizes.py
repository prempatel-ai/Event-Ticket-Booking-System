"""Concurrency tests for mixed ticket request sizes and capacity bounds."""

import random

import pytest
from django.db.models import Sum

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.bookings.services import BookingService
from apps.common.clock import get_clock
from tests.concurrency.helpers import (
    assert_no_unexpected,
    assert_seat_invariant,
    make_users,
    run_in_parallel,
)
from tests.factories import make_event


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
@pytest.mark.parametrize("seed", [1, 2, 3])
def test_parallel_bookings_with_mixed_sizes_never_exceed_capacity(fixed_clock, seed: int) -> None:
    """60 concurrent requests of 1..4 tickets never exceed 25 seats across seeds."""
    rng = random.Random(seed)
    ticket_sizes = [rng.randint(1, 4) for _ in range(60)]
    users = make_users(60)
    event = make_event(code=f"MIX-{seed}", seats_available=25)
    service = BookingService(get_clock())

    outcomes = run_in_parallel(
        [
            lambda u=u, t=tickets: service.book(u, event.id, t)
            for u, tickets in zip(users, ticket_sizes, strict=True)
        ]
    )
    assert_no_unexpected(outcomes)
    assert all(o.ok or o.code == "not_enough_seats" for o in outcomes)

    event.refresh_from_db()
    assert event.seats_available >= 0
    assert_seat_invariant(event.id, initial_seats=25)

    booked_from_outcomes = sum(o.value.tickets for o in outcomes if o.ok)
    confirmed_sum = (
        Booking.objects.filter(event=event, status=Status.CONFIRMED).aggregate(
            total=Sum("tickets")
        )["total"]
        or 0
    )
    assert booked_from_outcomes == confirmed_sum == 25 - event.seats_available


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_oversized_requests_all_rejected_without_changing_seats(fixed_clock) -> None:
    """Concurrent requests exceeding total capacity all fail with not_enough_seats."""
    users = make_users(20)
    event = make_event(code="OVERSIZE-10", seats_available=10)
    service = BookingService(get_clock())

    outcomes = run_in_parallel([lambda u=u: service.book(u, event.id, 11) for u in users])
    assert_no_unexpected(outcomes)
    assert all((not o.ok) and o.code == "not_enough_seats" for o in outcomes)
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.filter(event=event).count() == 0

"""Concurrency tests proving BookingService and POST /book cannot oversell."""

import pytest
from django.db.models import Sum

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.bookings.services import BookingService
from apps.common.clock import get_clock
from apps.events.models import Event
from tests.concurrency.helpers import (
    api_post,
    assert_no_unexpected,
    assert_seat_invariant,
    make_users,
    run_in_parallel,
)
from tests.factories import make_event, make_past_event, make_user


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_50_parallel_single_ticket_bookings_for_10_seats_exactly_10_succeed(fixed_clock) -> None:
    """50 concurrent 1-ticket bookings for 10 seats allow 10 and reject 40 with not_enough_seats."""
    users = make_users(50)
    event = make_event(code="HEADLINE-50", seats_available=10)
    service = BookingService(get_clock())

    outcomes = run_in_parallel([lambda u=u: service.book(u, event.id, 1) for u in users])
    assert_no_unexpected(outcomes)

    succeeded = [o for o in outcomes if o.ok]
    rejected = [o for o in outcomes if not o.ok]
    assert len(succeeded) == 10
    assert len(rejected) == 40
    assert all(o.code == "not_enough_seats" for o in rejected)

    booking_ids = {o.value.id for o in succeeded}
    assert len(booking_ids) == 10

    event.refresh_from_db()
    assert event.seats_available == 0
    assert Booking.objects.filter(event=event, status=Status.CONFIRMED).count() == 10
    assert (
        Booking.objects.filter(event=event, status=Status.CONFIRMED).aggregate(
            total=Sum("tickets")
        )["total"]
        == 10
    )
    assert_seat_invariant(event.id, initial_seats=10)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_20_parallel_api_bookings_for_5_seats_exactly_5_succeed(fixed_clock) -> None:
    """20 concurrent HTTP POST /book requests for 5 seats produce five 201 and fifteen 409."""
    users = make_users(20)
    event = make_event(code="API-RACE-5", seats_available=5)

    outcomes = run_in_parallel(
        [lambda u=u: api_post(u, f"/api/events/{event.id}/book", {"tickets": 1}) for u in users]
    )
    assert_no_unexpected(outcomes)

    statuses = [o.value[0] for o in outcomes]
    assert statuses.count(201) == 5
    assert statuses.count(409) == 15
    assert 500 not in statuses
    for status_code, body in (o.value for o in outcomes):
        if status_code == 409:
            assert body["error"]["code"] == "not_enough_seats"

    event.refresh_from_db()
    assert event.seats_available == 0
    assert_seat_invariant(event.id, initial_seats=5)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_same_user_parallel_bookings_are_all_counted(fixed_clock) -> None:
    """Same user firing 20 concurrent bookings on 10 seats gets 10 distinct confirmed rows."""
    user = make_user()
    event = make_event(code="SAME-USER-10", seats_available=10)
    service = BookingService(get_clock())

    outcomes = run_in_parallel([lambda: service.book(user, event.id, 1) for _ in range(20)])
    assert_no_unexpected(outcomes)

    succeeded = [o for o in outcomes if o.ok]
    rejected = [o for o in outcomes if not o.ok]
    assert len(succeeded) == 10
    assert len(rejected) == 10
    assert all(o.code == "not_enough_seats" for o in rejected)
    assert_seat_invariant(event.id, initial_seats=10)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_bookings_on_two_events_do_not_interfere(fixed_clock) -> None:
    """40 concurrent threads split across two 10-seat events leave 10 bookings per event."""
    users = make_users(40)
    event_a = make_event(code="TWO-EVT-A", seats_available=10)
    event_b = make_event(code="TWO-EVT-B", seats_available=10)
    service = BookingService(get_clock())

    tasks = [
        (lambda u=u, eid=(event_a.id if idx % 2 == 0 else event_b.id): service.book(u, eid, 1))
        for idx, u in enumerate(users)
    ]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)

    assert len([o for o in outcomes if o.ok]) == 20
    assert Event.objects.get(pk=event_a.id).seats_available == 0
    assert Event.objects.get(pk=event_b.id).seats_available == 0
    assert_seat_invariant(event_a.id, initial_seats=10)
    assert_seat_invariant(event_b.id, initial_seats=10)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_bookings_on_started_event_are_all_rejected(fixed_clock) -> None:
    """Concurrent bookings on an already-started event all fail with event_started."""
    users = make_users(15)
    event = make_past_event(code="PAST-CONC", seats_available=10)
    service = BookingService(get_clock())

    outcomes = run_in_parallel([lambda u=u: service.book(u, event.id, 1) for u in users])
    assert_no_unexpected(outcomes)
    assert all((not o.ok) and o.code == "event_started" for o in outcomes)
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.filter(event=event).count() == 0


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_bookings_get_unique_references(fixed_clock) -> None:
    """20 concurrent bookings all receive distinct valid EVT- references."""
    event = make_event(seats_available=20)
    users = make_users(20)

    def task(u):
        return lambda: BookingService(get_clock()).book(u, event.id, 1)

    outcomes = run_in_parallel([task(u) for u in users])
    assert_no_unexpected(outcomes)
    assert all(o.ok for o in outcomes)
    refs = [o.value.reference for o in outcomes]
    assert len(set(refs)) == 20
    assert all(ref.startswith("EVT-") and len(ref) == 10 for ref in refs)

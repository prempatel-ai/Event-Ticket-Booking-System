"""Concurrency tests proving CancellationService restores seats at most once."""

import pytest

from apps.bookings.constants import Status
from apps.bookings.services import BookingService, CancellationService
from apps.common.clock import get_clock
from tests.concurrency.helpers import (
    api_post,
    assert_no_unexpected,
    assert_seat_invariant,
    make_users,
    run_in_parallel,
)
from tests.factories import make_booking, make_event, make_user


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_10_parallel_cancels_of_one_booking_only_one_succeeds_and_seats_restored_once(
    fixed_clock,
) -> None:
    """10 concurrent cancel calls for one booking succeed once and restore tickets once."""
    user = make_user(password=None)
    event = make_event(code="CAN-10", seats_available=5)
    booking = make_booking(user=user, event=event, tickets=3)
    service = CancellationService(get_clock())

    outcomes = run_in_parallel([lambda: service.cancel(user, booking.id) for _ in range(10)])
    assert_no_unexpected(outcomes)

    succeeded = [o for o in outcomes if o.ok]
    rejected = [o for o in outcomes if not o.ok]
    assert len(succeeded) == 1
    assert len(rejected) == 9
    assert all(o.code == "already_cancelled" for o in rejected)

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CANCELLED
    assert booking.cancelled_at == fixed_clock.now()
    assert event.seats_available == 8
    assert_seat_invariant(event.id, initial_seats=8)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_10_parallel_api_cancels_of_one_booking(fixed_clock) -> None:
    """10 concurrent HTTP POST /cancel calls return one 200 and nine 409 already_cancelled."""
    user = make_user(password=None)
    event = make_event(code="CAN-API-10", seats_available=4)
    booking = make_booking(user=user, event=event, tickets=2)

    outcomes = run_in_parallel(
        [lambda: api_post(user, f"/api/bookings/{booking.id}/cancel") for _ in range(10)]
    )
    assert_no_unexpected(outcomes)

    statuses = [o.value[0] for o in outcomes]
    assert statuses.count(200) == 1
    assert statuses.count(409) == 9
    for status_code, body in (o.value for o in outcomes):
        if status_code == 409:
            assert body["error"]["code"] == "already_cancelled"

    event.refresh_from_db()
    assert event.seats_available == 6
    assert_seat_invariant(event.id, initial_seats=6)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_two_parallel_cancels_per_booking_across_30_bookings(fixed_clock) -> None:
    """60 threads firing 2 parallel cancels per booking across 30 bookings restore exactly 30."""
    users = make_users(30)
    event = make_event(code="CAN-30X2", seats_available=20)
    bookings = [make_booking(user=u, event=event, tickets=1) for u in users]
    service = CancellationService(get_clock())

    tasks = [
        lambda b=booking, u=booking.user: service.cancel(u, b.id)
        for booking in bookings
        for _ in range(2)
    ]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)

    succeeded = [o for o in outcomes if o.ok]
    rejected = [o for o in outcomes if not o.ok]
    assert len(succeeded) == 30
    assert len(rejected) == 30
    assert all(o.code == "already_cancelled" for o in rejected)

    event.refresh_from_db()
    assert event.seats_available == 50
    assert_seat_invariant(event.id, initial_seats=50)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_cancel_by_non_owner_and_owner_only_owner_succeeds(fixed_clock) -> None:
    """Concurrent cancel race between owner and intruders only allows owner at most once."""
    owner = make_user(password=None)
    intruders = make_users(10)
    event = make_event(code="CAN-OWN-RACE", seats_available=10)
    booking = make_booking(user=owner, event=event, tickets=4)
    service = CancellationService(get_clock())

    tasks = [lambda: service.cancel(owner, booking.id)] + [
        lambda u=u: service.cancel(u, booking.id) for u in intruders
    ]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)

    assert outcomes[0].ok is True
    assert all(
        (not o.ok) and o.code in {"permission_denied", "already_cancelled"} for o in outcomes[1:]
    )
    event.refresh_from_db()
    assert event.seats_available == 14
    assert_seat_invariant(event.id, initial_seats=14)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_cancel_and_booking_keep_invariant(fixed_clock) -> None:
    """Cancelling a booking while other threads race to book freed seats keeps seat invariant."""
    owner = make_user(password=None)
    bookers = make_users(15)
    event = make_event(code="CAN-AND-BOOK", seats_available=2)
    booking = make_booking(user=owner, event=event, tickets=3)
    book_svc = BookingService(get_clock())
    cancel_svc = CancellationService(get_clock())

    tasks = [lambda: cancel_svc.cancel(owner, booking.id)] + [
        lambda u=u: book_svc.book(u, event.id, 1) for u in bookers
    ]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)
    assert outcomes[0].ok is True
    assert all(o.ok or o.code == "not_enough_seats" for o in outcomes[1:])
    assert_seat_invariant(event.id, initial_seats=5)

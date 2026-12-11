"""Unit and database tests for CancellationService."""

import ast
import inspect
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.bookings.services import CancellationService, get_cancellation_service
from apps.bookings.services import cancellation_service as cancellation_service_module
from apps.common.clock import FixedClock, get_clock
from apps.common.exceptions import (
    BookingAlreadyCancelled,
    BookingNotFound,
    EventAlreadyStarted,
    NotBookingOwner,
)
from tests.factories import make_admin, make_booking, make_event, make_past_event, make_user


@pytest.mark.django_db
def test_owner_can_cancel_sets_status_and_cancelled_at_from_clock(fixed_clock) -> None:
    """Owner cancellation marks status=cancelled and records cancelled_at from clock."""
    user = make_user()
    event = make_event(seats_available=7)
    booking = make_booking(user=user, event=event, tickets=2)

    cancelled = get_cancellation_service().cancel(user, booking.id)
    assert cancelled.status == Status.CANCELLED
    assert cancelled.cancelled_at == fixed_clock.now()


@pytest.mark.django_db
def test_returned_booking_matches_database_after_reload(fixed_clock) -> None:
    """Returned Booking instance matches the persisted PostgreSQL row."""
    user = make_user()
    event = make_event(seats_available=5)
    booking = make_booking(user=user, event=event, tickets=2)

    returned = CancellationService(get_clock()).cancel(user, booking.id)
    reloaded = Booking.objects.get(pk=booking.pk)
    assert returned.status == reloaded.status == Status.CANCELLED
    assert returned.cancelled_at == reloaded.cancelled_at == fixed_clock.now()


@pytest.mark.django_db
def test_cancel_restores_tickets_to_seats(fixed_clock) -> None:
    """Cancelling a booking restores its tickets to event.seats_available."""
    user = make_user()
    event = make_event(seats_available=7)
    booking = make_booking(user=user, event=event, tickets=3)

    CancellationService(get_clock()).cancel(user, booking.id)
    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_cancel_restores_seats_on_a_sold_out_event(fixed_clock) -> None:
    """Cancelling on a sold-out event restores its tickets cleanly."""
    user = make_user()
    event = make_event(seats_available=0)
    booking = make_booking(user=user, event=event, tickets=4)

    CancellationService(get_clock()).cancel(user, booking.id)
    event.refresh_from_db()
    assert event.seats_available == 4


@pytest.mark.django_db
def test_cancel_only_affects_target_booking_and_its_event(fixed_clock) -> None:
    """Cancelling one booking leaves unrelated bookings and events unchanged."""
    user = make_user()
    other_user = make_user()
    other_event = make_event(code="OTHER-C", seats_available=20)
    other_booking = make_booking(user=other_user, event=other_event, tickets=5)

    target_event = make_event(code="TARGET-C", seats_available=10)
    target_booking = make_booking(user=user, event=target_event, tickets=3)

    CancellationService(get_clock()).cancel(user, target_booking.id)

    other_booking.refresh_from_db()
    other_event.refresh_from_db()
    assert other_booking.status == Status.CONFIRMED
    assert other_event.seats_available == 20


@pytest.mark.django_db
def test_cancel_one_of_two_bookings_restores_only_its_tickets(fixed_clock) -> None:
    """Cancelling one booking on an event restores only that booking's tickets."""
    user = make_user()
    event = make_event(seats_available=5)
    first = make_booking(user=user, event=event, tickets=2)
    second = make_booking(user=user, event=event, tickets=3)

    CancellationService(get_clock()).cancel(user, first.id)
    first.refresh_from_db()
    second.refresh_from_db()
    event.refresh_from_db()
    assert first.status == Status.CANCELLED
    assert second.status == Status.CONFIRMED
    assert event.seats_available == 7


@pytest.mark.django_db
def test_other_user_gets_not_booking_owner_and_nothing_changes(fixed_clock) -> None:
    """Another regular user cannot cancel someone else's booking."""
    owner = make_user()
    intruder = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=owner, event=event, tickets=2)

    with pytest.raises(NotBookingOwner):
        CancellationService(get_clock()).cancel(intruder, booking.id)

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert event.seats_available == 10


@pytest.mark.django_db
def test_admin_cannot_cancel_another_users_booking(fixed_clock) -> None:
    """Staff admins get no override to cancel another user's booking."""
    owner = make_user()
    admin = make_admin()
    event = make_event(seats_available=10)
    booking = make_booking(user=owner, event=event, tickets=2)

    with pytest.raises(NotBookingOwner):
        CancellationService(get_clock()).cancel(admin, booking.id)

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert event.seats_available == 10


@pytest.mark.django_db
def test_admin_can_cancel_own_booking(fixed_clock) -> None:
    """Staff admins may cancel bookings they created themselves."""
    admin = make_admin()
    event = make_event(seats_available=4)
    booking = make_booking(user=admin, event=event, tickets=2)

    cancelled = CancellationService(get_clock()).cancel(admin, booking.id)
    event.refresh_from_db()
    assert cancelled.status == Status.CANCELLED
    assert event.seats_available == 6


@pytest.mark.django_db
def test_started_event_raises_event_started_and_nothing_changes(fixed_clock) -> None:
    """Cannot cancel a booking for an already-started event."""
    user = make_user()
    event = make_past_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=2)

    with pytest.raises(EventAlreadyStarted):
        CancellationService(get_clock()).cancel(user, booking.id)

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert event.seats_available == 10


@pytest.mark.django_db
def test_event_starting_exactly_now_raises_event_started(fixed_clock) -> None:
    """Exact start instant (starts_at == now) blocks cancellation."""
    user = make_user()
    event = make_event(starts_at=fixed_clock.now(), seats_available=10)
    booking = make_booking(user=user, event=event, tickets=1)

    with pytest.raises(EventAlreadyStarted):
        CancellationService(get_clock()).cancel(user, booking.id)


@pytest.mark.django_db
def test_event_starting_one_microsecond_after_now_can_be_cancelled(fixed_clock) -> None:
    """One microsecond before starts_at is still cancellable."""
    user = make_user()
    event = make_event(
        starts_at=fixed_clock.now() + timedelta(microseconds=1),
        seats_available=5,
    )
    booking = make_booking(user=user, event=event, tickets=2)

    cancelled = CancellationService(get_clock()).cancel(user, booking.id)
    event.refresh_from_db()
    assert cancelled.status == Status.CANCELLED
    assert event.seats_available == 7


@pytest.mark.django_db
def test_already_cancelled_raises_and_seats_not_restored_again(fixed_clock) -> None:
    """Cancelling an already cancelled booking raises without restoring seats twice."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=3, status=Status.CANCELLED)

    with pytest.raises(BookingAlreadyCancelled):
        CancellationService(get_clock()).cancel(user, booking.id)

    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_unknown_booking_raises_booking_not_found(fixed_clock) -> None:
    """Cancelling an unknown booking id raises BookingNotFound."""
    user = make_user()
    with pytest.raises(BookingNotFound):
        CancellationService(get_clock()).cancel(user, 999_999_999)


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("as_owner", "status", "past", "expected_exc"),
    [
        (False, Status.CANCELLED, True, NotBookingOwner),
        (True, Status.CANCELLED, True, BookingAlreadyCancelled),
        (True, Status.CONFIRMED, True, EventAlreadyStarted),
    ],
)
def test_check_order_not_found_then_owner_then_cancelled_then_started(
    fixed_clock,
    as_owner: bool,
    status: str,
    past: bool,
    expected_exc: type[Exception],
) -> None:
    """Verify precedence: owner -> already_cancelled -> event_started."""
    owner = make_user()
    caller = owner if as_owner else make_user()
    event = make_past_event() if past else make_event()
    booking = make_booking(user=owner, event=event, status=status)

    with pytest.raises(expected_exc):
        CancellationService(get_clock()).cancel(caller, booking.id)


@pytest.mark.django_db
def test_lost_race_on_status_flip_raises_already_cancelled_without_restoring_seats(
    fixed_clock, monkeypatch
) -> None:
    """If another transaction flips status first, cancel skips seat restoration."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=3)
    service = CancellationService(get_clock())
    original_load = service._load_booking

    def _race_load(booking_id: int) -> Booking:
        loaded = original_load(booking_id)
        Booking.objects.filter(pk=booking_id).update(
            status=Status.CANCELLED,
            cancelled_at=fixed_clock.now(),
        )
        return loaded

    monkeypatch.setattr(service, "_load_booking", _race_load)
    with pytest.raises(BookingAlreadyCancelled):
        service.cancel(user, booking.id)

    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_failure_restoring_seats_rolls_back_the_status_flip(fixed_clock, monkeypatch) -> None:
    """If restoring seats fails, the prior status flip rolls back inside the transaction."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=3)
    service = CancellationService(get_clock())

    def _boom(event_id: int, tickets: int) -> None:
        raise RuntimeError("simulated restore failure")

    monkeypatch.setattr(service, "_restore_seats", _boom)
    with pytest.raises(RuntimeError, match="simulated restore failure"):
        service.cancel(user, booking.id)

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert booking.cancelled_at is None
    assert event.seats_available == 10


@pytest.mark.django_db
def test_statements_run_in_order_select_then_flip_then_restore(fixed_clock) -> None:
    """SQL executes SELECT booking, UPDATE booking flip, then UPDATE event restore."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=2)
    service = get_cancellation_service()

    with CaptureQueriesContext(connection) as ctx:
        service.cancel(user, booking.id)

    statements = [q["sql"] for q in ctx.captured_queries if "SAVEPOINT" not in q["sql"].upper()]
    assert len(statements) == 3
    assert statements[0].lstrip().upper().startswith("SELECT")
    assert "FOR UPDATE" not in statements[0].upper()
    assert statements[1].lstrip().upper().startswith('UPDATE "BOOKINGS_BOOKING"') or (
        statements[1].lstrip().upper().startswith("UPDATE") and "bookings_booking" in statements[1]
    )
    assert statements[2].lstrip().upper().startswith("UPDATE") and "events_event" in statements[2]


@pytest.mark.django_db
def test_service_uses_the_injected_clock() -> None:
    """CancellationService uses its injected clock rather than SystemClock."""
    user = make_user()
    past_year_event = make_event(
        code="CLK-2020",
        starts_at=datetime(2020, 1, 1, 12, 0, tzinfo=UTC),
        seats_available=5,
    )
    future_year_event = make_event(
        code="CLK-2099",
        starts_at=datetime(2099, 1, 1, 12, 0, tzinfo=UTC),
        seats_available=5,
    )
    past_booking = make_booking(
        user=user,
        event=past_year_event,
        tickets=1,
        booked_at=datetime(2019, 12, 1, 12, 0, tzinfo=UTC),
    )
    future_booking = make_booking(
        user=user,
        event=future_year_event,
        tickets=1,
        booked_at=datetime(2026, 1, 1, 12, 0, tzinfo=UTC),
    )

    early_clock = FixedClock(datetime(2019, 12, 31, 12, 0, tzinfo=UTC))
    cancelled = CancellationService(early_clock).cancel(user, past_booking.id)
    assert cancelled.cancelled_at == early_clock.now()

    late_clock = FixedClock(datetime(2100, 1, 1, 12, 0, tzinfo=UTC))
    with pytest.raises(EventAlreadyStarted):
        CancellationService(late_clock).cancel(user, future_booking.id)


@pytest.mark.django_db
def test_price_snapshot_unchanged_after_cancel(fixed_clock) -> None:
    """Cancelling a booking preserves unit_price and total_price snapshots."""
    user = make_user()
    event = make_event(ticket_price=Decimal("45.00"), seats_available=5)
    booking = make_booking(user=user, event=event, tickets=2)

    cancelled = CancellationService(get_clock()).cancel(user, booking.id)
    assert cancelled.unit_price == Decimal("45.00")
    assert cancelled.total_price == Decimal("90.00")


@pytest.mark.django_db
def test_failed_cancel_leaves_outer_transaction_usable(fixed_clock) -> None:
    """After a domain cancellation failure, outer DB queries remain usable."""
    user = make_user()
    booking = make_booking(user=user, status=Status.CANCELLED)
    with pytest.raises(BookingAlreadyCancelled):
        CancellationService(get_clock()).cancel(user, booking.id)
    assert Booking.objects.filter(pk=booking.pk).count() == 1


def test_cancellation_service_module_has_no_drf_imports() -> None:
    """apps/bookings/services/cancellation_service.py must not import rest_framework."""
    tree = ast.parse(inspect.getsource(cancellation_service_module))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "rest_framework" not in imported_roots

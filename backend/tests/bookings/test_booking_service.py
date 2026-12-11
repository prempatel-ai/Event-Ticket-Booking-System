"""Unit and database tests for BookingService."""

import ast
import inspect
from decimal import Decimal

import pytest
from apps.bookings.services import BookingService, get_booking_service
from apps.bookings.services import booking_service as booking_service_module
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.clock import get_clock
from tests.factories import make_admin, make_booking, make_event, make_user
from tests.helpers import table_queries


@pytest.mark.django_db
def test_book_decrements_seats_by_tickets(fixed_clock) -> None:
    """Booking decrements event.seats_available by the requested ticket count."""
    user = make_user()
    event = make_event(seats_available=20)
    BookingService(get_clock()).book(user, event.id, 3)
    event.refresh_from_db()
    assert event.seats_available == 17


@pytest.mark.django_db
def test_book_creates_confirmed_booking_for_user_event_and_tickets(fixed_clock) -> None:
    """Booking creates a confirmed Booking linked to user and event."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 4)
    assert booking.id is not None
    assert booking.user_id == user.id
    assert booking.event_id == event.id
    assert booking.tickets == 4
    assert booking.status == Status.CONFIRMED
    assert Booking.objects.filter(pk=booking.pk).exists()


@pytest.mark.django_db
def test_unit_price_snapshot_equals_event_price_at_booking_time(fixed_clock) -> None:
    """Booking unit_price captures the event ticket_price at booking time."""
    user = make_user()
    event = make_event(ticket_price=Decimal("42.50"), seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 2)
    assert booking.unit_price == Decimal("42.50")


@pytest.mark.django_db
def test_unit_price_is_a_snapshot_not_a_live_reference(fixed_clock) -> None:
    """Later event price edits do not alter stored booking unit_price or total_price."""
    user = make_user()
    event = make_event(ticket_price=Decimal("30.00"), seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 2)
    event.ticket_price = Decimal("99.00")
    event.save(update_fields=["ticket_price"])
    reloaded = Booking.objects.get(pk=booking.pk)
    assert reloaded.unit_price == Decimal("30.00")
    assert reloaded.total_price == Decimal("60.00")


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("unit_price", "tickets", "expected_total"),
    [
        (Decimal("19.99"), 3, Decimal("59.97")),
        (Decimal("0.10"), 3, Decimal("0.30")),
        (Decimal("33.33"), 7, Decimal("233.31")),
    ],
)
def test_total_price_is_exact_decimal_product(
    fixed_clock, unit_price: Decimal, tickets: int, expected_total: Decimal
) -> None:
    """total_price is computed cleanly using exact Decimal arithmetic."""
    user = make_user()
    event = make_event(ticket_price=unit_price, seats_available=20)
    booking = BookingService(get_clock()).book(user, event.id, tickets)
    assert booking.total_price == expected_total


@pytest.mark.django_db
def test_free_event_books_with_zero_total(fixed_clock) -> None:
    """Booking a free event records 0.00 unit_price and total_price."""
    user = make_user()
    event = make_event(ticket_price=Decimal("0.00"), seats_available=5)
    booking = BookingService(get_clock()).book(user, event.id, 3)
    assert booking.unit_price == Decimal("0.00")
    assert booking.total_price == Decimal("0.00")


@pytest.mark.django_db
def test_booked_at_comes_from_injected_clock(fixed_clock) -> None:
    """booked_at equals the exact instant from the injected clock."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 1)
    assert booking.booked_at == fixed_clock.now()


@pytest.mark.django_db
def test_new_booking_has_no_cancelled_at(fixed_clock) -> None:
    """Newly created confirmed booking leaves cancelled_at as None."""
    user = make_user()
    event = make_event(seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 1)
    assert booking.cancelled_at is None


@pytest.mark.django_db
def test_booking_exact_remaining_seats_leaves_zero_and_sold_out(fixed_clock) -> None:
    """Booking all remaining seats leaves seats_available at 0."""
    user = make_user()
    event = make_event(seats_available=5)
    booking = BookingService(get_clock()).book(user, event.id, 5)
    event.refresh_from_db()
    assert booking.tickets == 5
    assert event.seats_available == 0


@pytest.mark.django_db
def test_returned_booking_has_event_loaded(fixed_clock, django_assert_num_queries) -> None:
    """Returned Booking already has event loaded so attribute access issues 0 queries."""
    user = make_user()
    event = make_event(name="Preloaded Event", seats_available=10)
    booking = BookingService(get_clock()).book(user, event.id, 1)
    with django_assert_num_queries(0):
        assert booking.event.name == "Preloaded Event"


@pytest.mark.django_db
def test_statements_run_in_order_update_then_select_then_insert(fixed_clock) -> None:
    """SQL runs guarded UPDATE on events, then SELECT price, then INSERT booking."""
    user = make_user()
    event = make_event(seats_available=10)
    service = get_booking_service()
    with CaptureQueriesContext(connection) as ctx:
        service.book(user, event.id, 2)

    event_sql = table_queries(ctx, "events_event")
    booking_sql = table_queries(ctx, "bookings_booking")
    assert len(event_sql) == 2
    assert event_sql[0].lstrip().upper().startswith("UPDATE")
    assert "FOR UPDATE" not in event_sql[0].upper()
    assert event_sql[1].lstrip().upper().startswith("SELECT")
    assert len(booking_sql) == 1
    assert booking_sql[0].lstrip().upper().startswith("INSERT")


@pytest.mark.django_db
def test_same_user_can_book_same_event_twice_as_separate_bookings(fixed_clock) -> None:
    """A user may book the same event multiple times as distinct Booking records."""
    user = make_user()
    event = make_event(seats_available=10)
    service = BookingService(get_clock())
    first = service.book(user, event.id, 2)
    second = service.book(user, event.id, 3)
    assert first.pk != second.pk
    event.refresh_from_db()
    assert event.seats_available == 5


@pytest.mark.django_db
def test_admin_can_book(fixed_clock) -> None:
    """Staff admin users are allowed to book tickets via BookingService."""
    admin = make_admin()
    event = make_event(seats_available=10)
    booking = BookingService(get_clock()).book(admin, event.id, 2)
    assert booking.user_id == admin.id


@pytest.mark.django_db
def test_other_events_and_bookings_untouched(fixed_clock) -> None:
    """Booking one event does not mutate other events or existing bookings."""
    user = make_user()
    other_event = make_event(code="OTHER-EVT", seats_available=50)
    existing_booking = make_booking(user=user, event=other_event, tickets=2)
    target_event = make_event(code="TARGET-EVT", seats_available=10)

    BookingService(get_clock()).book(user, target_event.id, 4)

    other_event.refresh_from_db()
    existing_booking.refresh_from_db()
    assert other_event.seats_available == 50
    assert existing_booking.tickets == 2


@pytest.mark.django_db
@pytest.mark.parametrize("bad_tickets", [0, -1, True, "2", 1.5])
def test_service_rejects_non_positive_or_non_int_tickets_with_value_error(
    fixed_clock, bad_tickets
) -> None:
    """Programmer-error guard rejects invalid ticket values without touching DB."""
    user = make_user()
    event = make_event(seats_available=10)
    with pytest.raises(ValueError):
        BookingService(get_clock()).book(user, event.id, bad_tickets)
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.count() == 0


def test_booking_service_module_has_no_drf_imports() -> None:
    """apps/bookings/services/booking_service.py must not import rest_framework."""
    tree = ast.parse(inspect.getsource(booking_service_module))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "rest_framework" not in imported_roots

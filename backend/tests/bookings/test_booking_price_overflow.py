"""Tests proving Booking.total_price supports max price x INT32_MAX tickets without overflow."""

from decimal import Decimal

import pytest

from apps.bookings.constants import Status
from apps.bookings.serializers import BookingSerializer
from apps.bookings.services import BookingService, CancellationService
from apps.common.clock import get_clock
from apps.common.validators import INT32_MAX
from tests.factories import make_event, make_user


@pytest.mark.django_db
def test_booking_with_max_price_and_two_billion_tickets_succeeds(fixed_clock) -> None:
    """Booking 2,000,000,000 tickets at max ticket_price persists exact 20-digit total."""
    user = make_user(password=None)
    event = make_event(
        code="BIG-2B",
        ticket_price=Decimal("99999999.99"),
        seats_available=2_000_000_000,
    )
    booking = BookingService(get_clock()).book(user, event.id, 2_000_000_000)
    booking.refresh_from_db()
    assert booking.total_price == Decimal("199999999980000000.00")
    assert BookingSerializer(booking).data["total_price"] == "199999999980000000.00"


@pytest.mark.django_db
def test_booking_total_at_int32_max_tickets_and_max_price_fits_column(fixed_clock) -> None:
    """INT32_MAX tickets at max price (99,999,999.99) fits cleanly in total_price."""
    user = make_user(password=None)
    event = make_event(
        code="BIG-MAX",
        ticket_price=Decimal("99999999.99"),
        seats_available=INT32_MAX,
    )
    booking = BookingService(get_clock()).book(user, event.id, INT32_MAX)
    expected_total = (Decimal("99999999.99") * INT32_MAX).quantize(Decimal("0.01"))
    booking.refresh_from_db()
    assert booking.total_price == expected_total
    assert expected_total == Decimal("214748364678525163.53")


@pytest.mark.django_db
def test_cancel_of_such_a_booking_restores_seats(fixed_clock) -> None:
    """Cancelling a 2B-ticket booking restores all seats to event.seats_available."""
    user = make_user(password=None)
    event = make_event(
        code="BIG-CAN",
        ticket_price=Decimal("99999999.99"),
        seats_available=2_000_000_000,
    )
    service_book = BookingService(get_clock())
    booking = service_book.book(user, event.id, 2_000_000_000)
    event.refresh_from_db()
    assert event.seats_available == 0

    cancelled = CancellationService(get_clock()).cancel(user, booking.id)
    assert cancelled.status == Status.CANCELLED
    event.refresh_from_db()
    assert event.seats_available == 2_000_000_000

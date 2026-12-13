"""Tests for BookingSerializer and EventSummarySerializer."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from apps.bookings.constants import Status
from apps.bookings.serializers import BookingSerializer
from tests.factories import make_booking, make_event


@pytest.mark.django_db
def test_exact_field_list_and_order(fixed_clock) -> None:
    """Serialized booking dict matches exact keys and order in docs/api.md section 5."""
    booking = make_booking()
    data = BookingSerializer(booking).data
    assert list(data.keys()) == [
        "id",
        "reference",
        "event",
        "tickets",
        "unit_price",
        "total_price",
        "status",
        "booked_at",
        "cancelled_at",
        "can_cancel",
    ]


@pytest.mark.django_db
def test_event_summary_fields(fixed_clock) -> None:
    """Nested event object exposes exact summary keys and UTC Z starts_at."""
    event = make_event(
        code="SUM-1",
        name="Summary Night",
        venue="Grand Arena",
        starts_at=datetime(2027, 3, 1, 18, 30, tzinfo=UTC),
    )
    booking = make_booking(event=event)
    summary = BookingSerializer(booking).data["event"]
    assert list(summary.keys()) == ["id", "code", "name", "venue", "starts_at"]
    assert summary == {
        "id": event.id,
        "code": "SUM-1",
        "name": "Summary Night",
        "venue": "Grand Arena",
        "starts_at": "2027-03-01T18:30:00Z",
    }


@pytest.mark.django_db
def test_money_fields_are_strings_with_two_decimals(fixed_clock) -> None:
    """unit_price and total_price serialize as fixed two-decimal strings."""
    event = make_event(ticket_price=Decimal("0.00"))
    booking = make_booking(event=event, tickets=3)
    data = BookingSerializer(booking).data
    assert data["unit_price"] == "0.00"
    assert data["total_price"] == "0.00"


@pytest.mark.django_db
def test_booked_at_and_cancelled_at_are_utc_with_z(fixed_clock) -> None:
    """booked_at and non-null cancelled_at serialize as UTC ISO strings ending in Z."""
    booked_at = datetime(2027, 1, 15, 10, 15, 0, tzinfo=UTC)
    cancelled_at = datetime(2027, 1, 15, 11, 15, 0, tzinfo=UTC)
    booking = make_booking(
        status=Status.CANCELLED,
        booked_at=booked_at,
        cancelled_at=cancelled_at,
    )
    data = BookingSerializer(booking).data
    assert data["booked_at"] == "2027-01-15T10:15:00Z"
    assert data["cancelled_at"] == "2027-01-15T11:15:00Z"


@pytest.mark.django_db
def test_cancelled_at_is_null_for_confirmed(fixed_clock) -> None:
    """Confirmed bookings serialize cancelled_at as None (JSON null)."""
    booking = make_booking(status=Status.CONFIRMED)
    assert BookingSerializer(booking).data["cancelled_at"] is None


@pytest.mark.django_db
def test_can_cancel_uses_injected_clock(fixed_clock) -> None:
    """can_cancel flips from True to False when FixedClock advances past starts_at."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(hours=1))
    booking = make_booking(event=event, status=Status.CONFIRMED)
    assert BookingSerializer(booking).data["can_cancel"] is True

    fixed_clock.advance(timedelta(hours=1))
    assert BookingSerializer(booking).data["can_cancel"] is False


@pytest.mark.django_db
def test_can_cancel_false_for_cancelled_booking(fixed_clock) -> None:
    """Cancelled future bookings report can_cancel=False."""
    booking = make_booking(status=Status.CANCELLED)
    assert BookingSerializer(booking).data["can_cancel"] is False


@pytest.mark.django_db
def test_serializes_many_bookings(fixed_clock) -> None:
    """BookingSerializer(..., many=True) serializes multiple bookings cleanly."""
    first = make_booking(tickets=1)
    second = make_booking(tickets=2)
    data = BookingSerializer([first, second], many=True).data
    assert [item["id"] for item in data] == [first.id, second.id]

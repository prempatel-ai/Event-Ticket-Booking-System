"""Tests for Booking.reference generation, DB constraints, collision retry, and API output."""

import re
from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction

from apps.bookings.models import Booking
from apps.bookings.services.booking_service import BookingService
from tests.factories import make_booking, make_event, make_user

REFERENCE_PATTERN = re.compile(r"^EVT-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$")


@pytest.mark.django_db
def test_booking_reference_format_and_alphabet(fixed_clock) -> None:
    """BookingService.book assigns a reference matching EVT- plus 6 Crockford-safe chars."""
    user = make_user()
    event = make_event(seats_available=5)
    booking = BookingService(fixed_clock).book(user, event.id, 1)
    assert REFERENCE_PATTERN.match(booking.reference), booking.reference


@pytest.mark.django_db
def test_booking_reference_persists_and_is_returned_in_api(auth_client, user, fixed_clock) -> None:
    """POST /api/events/{id}/book and GET /api/bookings/me expose the same reference."""
    event = make_event(seats_available=5)
    book_res = auth_client.post(f"/api/events/{event.id}/book", {"tickets": 2}, format="json")
    assert book_res.status_code == 201
    ref = book_res.json()["reference"]
    assert REFERENCE_PATTERN.match(ref)

    list_res = auth_client.get("/api/bookings/me")
    assert list_res.status_code == 200
    assert list_res.json()[0]["reference"] == ref


@pytest.mark.django_db
def test_db_rejects_duplicate_reference(fixed_clock) -> None:
    """PostgreSQL unique constraint rejects duplicate booking references."""
    event = make_event(seats_available=10)
    user = make_user()
    make_booking(user=user, event=event, reference="EVT-ABCDEF")
    with pytest.raises(IntegrityError), transaction.atomic():
        Booking.objects.create(
            user=user,
            event=event,
            tickets=1,
            unit_price=Decimal("10.00"),
            total_price=Decimal("10.00"),
            booked_at=fixed_clock.now(),
            reference="EVT-ABCDEF",
        )


@pytest.mark.django_db
@pytest.mark.parametrize(
    "bad_ref",
    [
        "",
        "EVT-000000",
        "EVT-111111",
        "EVT-OOOOOO",
        "EVT-IIIIII",
        "EVT-LLLLLL",
        "EVT-abc234",
        "BAD-234567",
        "EVT-23456",
    ],
)
def test_db_rejects_malformed_or_empty_reference(fixed_clock, bad_ref: str) -> None:
    """PostgreSQL CHECK constraint rejects empty or malformed booking references."""
    event = make_event(seats_available=5)
    user = make_user()
    with pytest.raises(IntegrityError), transaction.atomic():
        Booking.objects.create(
            user=user,
            event=event,
            tickets=1,
            unit_price=Decimal("10.00"),
            total_price=Decimal("10.00"),
            booked_at=fixed_clock.now(),
            reference=bad_ref,
        )


@pytest.mark.django_db
def test_booking_service_retries_on_reference_collision_and_succeeds(fixed_clock) -> None:
    """Collision on reference retries in a savepoint and succeeds without losing seats."""
    user = make_user()
    event = make_event(seats_available=5)
    make_booking(user=user, event=event, reference="EVT-222222")

    candidates = iter(["EVT-222222", "EVT-222222", "EVT-333333"])
    booking = BookingService(fixed_clock, reference_factory=lambda: next(candidates)).book(
        user, event.id, 2
    )
    assert booking.reference == "EVT-333333"
    event.refresh_from_db()
    assert event.seats_available == 3


@pytest.mark.django_db
def test_booking_service_raises_after_exhausting_reference_retries(fixed_clock) -> None:
    """Exhausting reference retry attempts rolls back the entire booking transaction."""
    user = make_user()
    event = make_event(seats_available=5)
    make_booking(user=user, event=event, reference="EVT-222222")

    with pytest.raises(RuntimeError, match="unique booking reference"):
        BookingService(fixed_clock, reference_factory=lambda: "EVT-222222").book(user, event.id, 2)

    event.refresh_from_db()
    assert event.seats_available == 5
    assert Booking.objects.filter(event=event).count() == 1

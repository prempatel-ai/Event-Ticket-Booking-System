"""Database constraint and model tests for Booking."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from tests.factories import make_booking, make_event, make_user


@pytest.mark.django_db
@pytest.mark.parametrize("bad_tickets", [0, -1, -100])
def test_db_rejects_zero_or_negative_tickets(bad_tickets: int) -> None:
    """PostgreSQL CHECK constraint rejects zero and negative ticket counts."""
    user = make_user()
    event = make_event(ticket_price=Decimal("10.00"))
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=bad_tickets,
                unit_price=Decimal("10.00"),
                total_price=Decimal("10.00") * bad_tickets,
                status=Status.CONFIRMED,
                booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
            )


@pytest.mark.django_db
def test_db_rejects_total_not_equal_unit_times_tickets() -> None:
    """PostgreSQL CHECK rejects total_price != unit_price * tickets."""
    user = make_user()
    event = make_event(ticket_price=Decimal("15.00"))
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=2,
                unit_price=Decimal("15.00"),
                total_price=Decimal("29.99"),
                status=Status.CONFIRMED,
                booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
            )


@pytest.mark.django_db
def test_total_equal_to_unit_times_tickets_is_accepted() -> None:
    """Exact Decimal product total_price = unit_price * tickets passes DB CHECK."""
    user = make_user()
    event = make_event(ticket_price=Decimal("0.10"))
    booking = Booking.objects.create(
        user=user,
        event=event,
        tickets=3,
        unit_price=Decimal("0.10"),
        total_price=Decimal("0.30"),
        status=Status.CONFIRMED,
        booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
        reference="EVT-234567",
    )
    assert booking.total_price == Decimal("0.30")


@pytest.mark.django_db
def test_db_rejects_negative_unit_price() -> None:
    """PostgreSQL CHECK constraint rejects negative unit_price."""
    user = make_user()
    event = make_event()
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=1,
                unit_price=Decimal("-1.00"),
                total_price=Decimal("-1.00"),
                status=Status.CONFIRMED,
                booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
            )


@pytest.mark.django_db
def test_zero_unit_price_with_zero_total_is_accepted() -> None:
    """Free events with 0.00 unit_price and 0.00 total_price are accepted."""
    user = make_user()
    event = make_event(ticket_price=Decimal("0.00"))
    booking = make_booking(user=user, event=event, tickets=4)
    assert booking.unit_price == Decimal("0.00")
    assert booking.total_price == Decimal("0.00")


@pytest.mark.django_db
def test_db_rejects_cancelled_status_without_cancelled_at() -> None:
    """Cancelled bookings must have a non-null cancelled_at timestamp at DB level."""
    user = make_user()
    event = make_event()
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=1,
                unit_price=Decimal("25.00"),
                total_price=Decimal("25.00"),
                status=Status.CANCELLED,
                booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
                cancelled_at=None,
            )


@pytest.mark.django_db
def test_db_rejects_confirmed_status_with_cancelled_at() -> None:
    """Confirmed bookings must have NULL cancelled_at at DB level."""
    user = make_user()
    event = make_event()
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=1,
                unit_price=Decimal("25.00"),
                total_price=Decimal("25.00"),
                status=Status.CONFIRMED,
                booked_at=now,
                cancelled_at=now,
            )


@pytest.mark.django_db
def test_db_accepts_cancelled_status_with_cancelled_at() -> None:
    """Cancelled booking with non-null cancelled_at satisfies DB CHECK."""
    booked = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    booking = make_booking(status=Status.CANCELLED, booked_at=booked)
    assert booking.status == Status.CANCELLED
    assert booking.cancelled_at == booked + timedelta(hours=1)


@pytest.mark.django_db
def test_db_rejects_invalid_status() -> None:
    """PostgreSQL CHECK constraint rejects status values outside confirmed/cancelled."""
    user = make_user()
    event = make_event()
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Booking.objects.create(
                user=user,
                event=event,
                tickets=1,
                unit_price=Decimal("25.00"),
                total_price=Decimal("25.00"),
                status="pending",
                booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
            )


@pytest.mark.django_db
def test_status_defaults_to_confirmed() -> None:
    """Status field defaults to Status.CONFIRMED when omitted."""
    user = make_user()
    event = make_event()
    booking = Booking.objects.create(
        user=user,
        event=event,
        tickets=1,
        unit_price=Decimal("25.00"),
        total_price=Decimal("25.00"),
        booked_at=datetime(2027, 1, 15, 12, 0, tzinfo=UTC),
        reference="EVT-234568",
    )
    assert booking.status == Status.CONFIRMED


@pytest.mark.django_db
def test_event_delete_raises_protected_error_when_booking_exists() -> None:
    """Deleting an Event with an existing Booking raises ProtectedError."""
    booking = make_booking()
    with pytest.raises(ProtectedError):
        booking.event.delete()


@pytest.mark.django_db
def test_user_delete_raises_protected_error_when_booking_exists() -> None:
    """Deleting a User with an existing Booking raises ProtectedError."""
    booking = make_booking()
    with pytest.raises(ProtectedError):
        booking.user.delete()


@pytest.mark.django_db
def test_related_names_expose_bookings_on_user_and_event() -> None:
    """Both user.bookings and event.bookings reverse managers work."""
    booking = make_booking()
    assert list(booking.user.bookings.all()) == [booking]
    assert list(booking.event.bookings.all()) == [booking]


@pytest.mark.django_db
def test_booked_at_is_stored_exactly_as_given() -> None:
    """booked_at stores explicit past timestamps without auto_now_add overwriting."""
    past_instant = datetime(2020, 5, 1, 8, 30, 0, tzinfo=UTC)
    booking = make_booking(booked_at=past_instant)
    reloaded = Booking.objects.get(pk=booking.pk)
    assert reloaded.booked_at == past_instant


def test_status_constants_are_defined_once() -> None:
    """Status TextChoices defines confirmed and cancelled cleanly and matches model choices."""
    assert Status.values == ["confirmed", "cancelled"]
    assert Booking._meta.get_field("status").choices == Status.choices


@pytest.mark.django_db
def test_str_has_no_extra_queries(django_assert_num_queries) -> None:
    """Booking.__str__ formats id and status without hitting related tables."""
    booking = make_booking()
    reloaded = Booking.objects.get(pk=booking.pk)
    with django_assert_num_queries(0):
        rendered = str(reloaded)
    assert rendered == f"Booking {reloaded.pk} ({reloaded.status})"


@pytest.mark.django_db
def test_check_framework_reports_no_errors_for_booking_model() -> None:
    """Django system checks report zero issues on the Booking model."""
    call_command("check")


@pytest.mark.django_db
def test_make_booking_factory_does_not_touch_seats() -> None:
    """make_booking creates a Booking row directly without modifying event.seats_available."""
    event = make_event(seats_available=40)
    make_booking(event=event, tickets=5)
    event.refresh_from_db()
    assert event.seats_available == 40

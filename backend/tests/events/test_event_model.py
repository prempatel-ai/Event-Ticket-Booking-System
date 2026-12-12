"""Tests for the Event model, normalization, ordering, and PostgreSQL constraints."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.db import IntegrityError, transaction

from apps.events.constants import Category
from apps.events.models import Event
from tests.factories import make_event


@pytest.mark.django_db
def test_save_strips_and_uppercases_code() -> None:
    """Saving an Event trims whitespace and uppercases code."""
    event = make_event(code="  rock-2027 ")
    event.refresh_from_db()
    assert event.code == "ROCK-2027"


@pytest.mark.django_db
def test_save_normalizes_code_when_update_fields_includes_code() -> None:
    """Partial save(update_fields=['code']) still normalizes code."""
    event = make_event(code="OLD-1")
    event.code = "  new-2  "
    event.save(update_fields=["code"])
    event.refresh_from_db()
    assert event.code == "NEW-2"


@pytest.mark.django_db
def test_save_accepts_non_ascii_code_and_passes_db_check() -> None:
    """Non-ASCII codes normalize cleanly and satisfy PostgreSQL upper(trim(code))."""
    event = make_event(code=" café-01 ")
    event.refresh_from_db()
    assert event.code == "CAFÉ-01"


@pytest.mark.django_db
def test_duplicate_code_raises_integrity_error() -> None:
    """Duplicate event codes raise IntegrityError at the database level."""
    make_event(code="CONF-1")
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            make_event(code="CONF-1")


@pytest.mark.django_db
def test_duplicate_code_differing_only_by_case_and_spaces_raises_integrity_error() -> None:
    """Duplicate codes differing only in case or whitespace raise IntegrityError."""
    make_event(code="CONF-1")
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            make_event(code="  conf-1 ")


@pytest.mark.django_db
def test_blank_code_after_trim_rejected_by_database() -> None:
    """Saving a whitespace-only code violates the non-empty code DB CHECK."""
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            make_event(code="   ")


@pytest.mark.django_db
def test_db_rejects_negative_seats() -> None:
    """PostgreSQL CHECK rejects negative seats_available on bulk_create and update."""
    starts = datetime(2027, 4, 1, 18, 0, tzinfo=UTC)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Event.objects.bulk_create(
                [
                    Event(
                        code="NEG-SEAT",
                        name="Negative Seats",
                        venue="Arena",
                        category=Category.CONCERT,
                        starts_at=starts,
                        ticket_price=Decimal("10.00"),
                        seats_available=-1,
                    )
                ]
            )

    event = make_event(code="VALID-SEAT", seats_available=5)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Event.objects.filter(pk=event.pk).update(seats_available=-1)


@pytest.mark.django_db
def test_db_rejects_negative_price() -> None:
    """PostgreSQL CHECK rejects negative ticket_price on bulk_create and update."""
    starts = datetime(2027, 4, 1, 18, 0, tzinfo=UTC)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Event.objects.bulk_create(
                [
                    Event(
                        code="NEG-PRICE",
                        name="Negative Price",
                        venue="Arena",
                        category=Category.CONCERT,
                        starts_at=starts,
                        ticket_price=Decimal("-0.01"),
                        seats_available=10,
                    )
                ]
            )

    event = make_event(code="VALID-PRICE", ticket_price=Decimal("10.00"))
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Event.objects.filter(pk=event.pk).update(ticket_price=Decimal("-1.00"))


@pytest.mark.django_db
@pytest.mark.parametrize("raw_code", [" abc ", "abc"])
def test_db_rejects_non_normalized_code_inserted_via_bulk_create(raw_code: str) -> None:
    """PostgreSQL CHECK rejects un-trimmed or lowercase codes inserted via bulk_create."""
    starts = datetime(2027, 4, 1, 18, 0, tzinfo=UTC)
    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Event.objects.bulk_create(
                [
                    Event(
                        code=raw_code,
                        name="Bypassed",
                        venue="Arena",
                        category=Category.CONCERT,
                        starts_at=starts,
                        ticket_price=Decimal("10.00"),
                        seats_available=10,
                    )
                ]
            )


@pytest.mark.django_db
def test_zero_seats_and_zero_price_are_allowed() -> None:
    """Zero seats_available and zero ticket_price are valid boundary values."""
    event = make_event(code="FREE-ZERO", seats_available=0, ticket_price=Decimal("0.00"))
    event.refresh_from_db()
    assert event.seats_available == 0
    assert event.ticket_price == Decimal("0.00")


@pytest.mark.django_db
def test_default_ordering_is_starts_at_then_id() -> None:
    """Default Event queryset orders ascending by starts_at, then id."""
    t1 = datetime(2027, 5, 1, 18, 0, tzinfo=UTC)
    t2 = t1 + timedelta(hours=2)

    later = make_event(code="LATER", starts_at=t2)
    second_at_t1 = make_event(code="FIRST-2", starts_at=t1)
    first_at_t1 = make_event(code="FIRST-1", starts_at=t1)

    ordered_ids = list(Event.objects.values_list("id", flat=True))
    assert ordered_ids == [second_at_t1.id, first_at_t1.id, later.id]


def test_category_values_come_from_single_constant() -> None:
    """Category TextChoices defines the six allowed category strings and drives model choices."""
    assert Category.values == ["concert", "conference", "sports", "theatre", "comedy", "movie"]
    assert list(Event._meta.get_field("category").choices) == list(Category.choices)


@pytest.mark.django_db
def test_invalid_category_fails_full_clean() -> None:
    """full_clean rejects categories outside Category.choices."""
    event = Event(
        code="BAD-CAT",
        name="Bad Category",
        venue="Hall",
        category="festival",
        starts_at=datetime(2027, 6, 1, 18, 0, tzinfo=UTC),
        ticket_price=Decimal("10.00"),
        seats_available=10,
    )
    with pytest.raises(ValidationError):
        event.full_clean()


@pytest.mark.django_db
def test_str_returns_code_and_name() -> None:
    """str(event) returns '<CODE>: <name>'."""
    event = make_event(code="rock-27", name="Rock Night")
    assert str(event) == "ROCK-27: Rock Night"


@pytest.mark.django_db
def test_starts_at_is_timezone_aware_after_roundtrip() -> None:
    """starts_at preserves UTC timezone awareness after DB roundtrip."""
    dt = datetime(2027, 7, 15, 20, 0, tzinfo=UTC)
    event = make_event(starts_at=dt)
    reloaded = Event.objects.get(pk=event.pk)
    assert reloaded.starts_at.tzinfo is not None
    assert reloaded.starts_at == dt


@pytest.mark.django_db
def test_check_framework_reports_no_errors_for_event_model() -> None:
    """Django system checks report zero issues for the Event model and constraints."""
    call_command("check")

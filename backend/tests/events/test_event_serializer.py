"""Tests for EventWriteSerializer validation, normalization, and uniqueness rules."""

from datetime import UTC, datetime
from decimal import Decimal

import pytest

from apps.events.constants import Category
from apps.events.serializers import EventWriteSerializer
from tests.factories import make_event


def _valid_payload(**overrides) -> dict:
    """Return a valid EventWriteSerializer payload with optional overrides."""
    payload = {
        "code": " rock-2027 ",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": Category.CONCERT,
        "starts_at": "2027-03-01T18:30:00Z",
        "ticket_price": "49.99",
        "seats_available": 120,
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_valid_payload_is_valid_and_code_is_normalized() -> None:
    """Valid payload passes validation and normalizes code."""
    serializer = EventWriteSerializer(data=_valid_payload())
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["code"] == "ROCK-2027"
    assert serializer.validated_data["ticket_price"] == Decimal("49.99")
    assert serializer.validated_data["seats_available"] == 120


@pytest.mark.django_db
def test_naive_starts_at_rejected_with_field_error() -> None:
    """Naive starts_at produces a field error on starts_at."""
    serializer = EventWriteSerializer(data=_valid_payload(starts_at="2027-03-01T18:30:00"))
    assert serializer.is_valid() is False
    assert "starts_at" in serializer.errors


@pytest.mark.django_db
def test_starts_at_offset_is_normalized_to_utc() -> None:
    """Offset-aware starts_at converts to UTC datetime."""
    serializer = EventWriteSerializer(data=_valid_payload(starts_at="2027-03-01T23:30:00+05:30"))
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["starts_at"] == datetime(2027, 3, 1, 18, 0, tzinfo=UTC)


@pytest.mark.django_db
def test_past_starts_at_is_allowed() -> None:
    """Creating or updating an event with a past starts_at is permitted."""
    serializer = EventWriteSerializer(data=_valid_payload(starts_at="2020-01-01T10:00:00Z"))
    assert serializer.is_valid(), serializer.errors


@pytest.mark.django_db
def test_negative_price_rejected() -> None:
    """Negative ticket_price is rejected."""
    serializer = EventWriteSerializer(data=_valid_payload(ticket_price="-0.01"))
    assert serializer.is_valid() is False
    assert "ticket_price" in serializer.errors


@pytest.mark.django_db
def test_price_with_three_decimals_rejected() -> None:
    """Price with more than two decimal places is rejected."""
    serializer = EventWriteSerializer(data=_valid_payload(ticket_price="10.999"))
    assert serializer.is_valid() is False
    assert "ticket_price" in serializer.errors


@pytest.mark.django_db
def test_price_over_eight_integer_digits_rejected() -> None:
    """Price exceeding max_digits=10 (8 integer + 2 decimal) is rejected."""
    serializer = EventWriteSerializer(data=_valid_payload(ticket_price="100000000.00"))
    assert serializer.is_valid() is False
    assert "ticket_price" in serializer.errors


@pytest.mark.django_db
def test_price_zero_accepted_and_price_string_accepted() -> None:
    """Zero price and formatted decimal strings are accepted."""
    for price in ("0", "0.00", 0, "19.99"):
        serializer = EventWriteSerializer(data=_valid_payload(ticket_price=price))
        assert serializer.is_valid(), serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("bad_seats", ["5", 5.5, True, -1, 1_000_001, None])
def test_seats_strict_integer_cases(bad_seats) -> None:
    """Non-integers, booleans, negative ints, >MAX_SEATS, and None fail on seats_available."""
    serializer = EventWriteSerializer(data=_valid_payload(seats_available=bad_seats))
    assert serializer.is_valid() is False
    assert "seats_available" in serializer.errors


@pytest.mark.django_db
def test_seats_zero_accepted_on_create() -> None:
    """Zero seats_available is valid when creating an event."""
    serializer = EventWriteSerializer(data=_valid_payload(seats_available=0))
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["seats_available"] == 0


@pytest.mark.django_db
@pytest.mark.parametrize("bad_category", ["Concert", "music", ""])
def test_category_invalid_and_wrong_case_rejected(bad_category: str) -> None:
    """Only exact lowercase Category values are accepted."""
    serializer = EventWriteSerializer(data=_valid_payload(category=bad_category))
    assert serializer.is_valid() is False
    assert "category" in serializer.errors


def test_category_choices_equal_category_constant() -> None:
    """EventWriteSerializer category choices match Category.choices."""
    field = EventWriteSerializer().fields["category"]
    assert list(field.choices.keys()) == list(Category.values)


@pytest.mark.django_db
@pytest.mark.parametrize("cat_value", ["comedy", "movie"])
def test_comedy_and_movie_categories_accepted_by_write_serializer(cat_value: str) -> None:
    """EventWriteSerializer accepts the new comedy and movie categories."""
    serializer = EventWriteSerializer(data=_valid_payload(category=cat_value))
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["category"] == cat_value


@pytest.mark.django_db
@pytest.mark.parametrize("wrong_case", ["Comedy", "Movie"])
def test_write_serializer_category_wrong_case_still_rejected(wrong_case: str) -> None:
    """Wrong-case category values such as Comedy or Movie remain rejected."""
    serializer = EventWriteSerializer(data=_valid_payload(category=wrong_case))
    assert serializer.is_valid() is False
    assert "category" in serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("field_name", ["name", "venue"])
@pytest.mark.parametrize("blank_value", ["", "   "])
def test_name_and_venue_blank_or_whitespace_rejected(
    field_name: str,
    blank_value: str,
) -> None:
    """Blank or whitespace-only name and venue fail validation."""
    serializer = EventWriteSerializer(data=_valid_payload(**{field_name: blank_value}))
    assert serializer.is_valid() is False
    assert field_name in serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("field_name", ["name", "venue"])
def test_name_and_venue_over_200_chars_rejected(field_name: str) -> None:
    """name and venue exceeding 200 characters fail validation."""
    serializer = EventWriteSerializer(data=_valid_payload(**{field_name: "X" * 201}))
    assert serializer.is_valid() is False
    assert field_name in serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("blank_code", ["", "   "])
def test_code_blank_or_whitespace_rejected(blank_code: str) -> None:
    """Blank or whitespace-only code fails validation."""
    serializer = EventWriteSerializer(data=_valid_payload(code=blank_code))
    assert serializer.is_valid() is False
    assert "code" in serializer.errors


@pytest.mark.django_db
def test_code_over_32_chars_rejected() -> None:
    """Code up to 32 characters is valid; 33 characters is rejected."""
    ok_serializer = EventWriteSerializer(data=_valid_payload(code="A" * 32))
    assert ok_serializer.is_valid(), ok_serializer.errors

    bad_serializer = EventWriteSerializer(data=_valid_payload(code="A" * 33))
    assert bad_serializer.is_valid() is False
    assert "code" in bad_serializer.errors


@pytest.mark.django_db
def test_code_duplicate_rejected_with_field_error() -> None:
    """Duplicate event code fails with the documented message on fields.code."""
    make_event(code="EVT-0001")
    serializer = EventWriteSerializer(data=_valid_payload(code="EVT-0001"))

    assert serializer.is_valid() is False
    assert serializer.errors["code"] == ["An event with this code already exists."]


@pytest.mark.django_db
def test_code_duplicate_rejected_case_insensitively_and_with_whitespace() -> None:
    """Duplicate code differing only by case or whitespace is rejected."""
    make_event(code="EVT-0001")
    serializer = EventWriteSerializer(data=_valid_payload(code=" evt-0001 "))

    assert serializer.is_valid() is False
    assert serializer.errors["code"] == ["An event with this code already exists."]


@pytest.mark.django_db
def test_update_keeps_own_code_valid() -> None:
    """Passing the existing event instance allows keeping its own code."""
    event = make_event(code="EVT-0001")
    serializer = EventWriteSerializer(
        instance=event,
        data=_valid_payload(code=" evt-0001 "),
    )
    assert serializer.is_valid(), serializer.errors


@pytest.mark.django_db
def test_update_to_another_events_code_rejected() -> None:
    """Updating an event to another existing event's code is rejected."""
    event1 = make_event(code="EVT-0001")
    make_event(code="EVT-0002")
    serializer = EventWriteSerializer(
        instance=event1,
        data=_valid_payload(code="EVT-0002"),
    )

    assert serializer.is_valid() is False
    assert serializer.errors["code"] == ["An event with this code already exists."]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "missing_field",
    ["code", "name", "venue", "category", "starts_at", "ticket_price", "seats_available"],
)
def test_each_missing_required_field_reports_required(missing_field: str) -> None:
    """Every required field reports an error when omitted from payload."""
    payload = _valid_payload()
    payload.pop(missing_field)
    serializer = EventWriteSerializer(data=payload)

    assert serializer.is_valid() is False
    assert missing_field in serializer.errors


@pytest.mark.django_db
def test_unknown_fields_are_ignored() -> None:
    """Unexpected payload keys are ignored without raising errors."""
    serializer = EventWriteSerializer(data=_valid_payload(extra_field="ignored"))
    assert serializer.is_valid(), serializer.errors
    assert "extra_field" not in serializer.validated_data

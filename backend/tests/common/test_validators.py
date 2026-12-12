"""Tests for StrictIntegerField, AwareDateTimeField, and shared validator constants."""

from datetime import UTC, date, datetime, timedelta, timezone

import pytest
from rest_framework import serializers
from rest_framework.exceptions import ValidationError

from apps.common.validators import (
    INT32_MAX,
    MAX_SEATS,
    AwareDateTimeField,
    QueryBooleanField,
    SafeCharField,
    StrictDateField,
    StrictIntegerField,
)


def _validate_strict_int(value, *, min_value=None, max_value=None):
    """Helper validating a single value through a serializer using StrictIntegerField."""

    class _Box(serializers.Serializer):
        count = StrictIntegerField(min_value=min_value, max_value=max_value)

    serializer = _Box(data={"count": value})
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data["count"]


def test_strict_integer_accepts_valid_values() -> None:
    """Valid Python ints at and inside boundaries are accepted and represented."""
    field = StrictIntegerField(min_value=0, max_value=MAX_SEATS)
    assert _validate_strict_int(0, min_value=0, max_value=MAX_SEATS) == 0
    assert _validate_strict_int(1, min_value=1, max_value=INT32_MAX) == 1
    assert _validate_strict_int(MAX_SEATS, min_value=0, max_value=MAX_SEATS) == MAX_SEATS
    assert _validate_strict_int(INT32_MAX, min_value=1, max_value=INT32_MAX) == INT32_MAX
    assert field.to_representation(42) == 42


@pytest.mark.parametrize(
    "bad_value",
    [True, False, "5", "abc", 5.0, 5.5, [], {}],
)
def test_strict_integer_rejects_non_integers(bad_value) -> None:
    """Booleans, strings, floats, lists, and dicts all fail with 'Must be a whole number.'."""
    with pytest.raises(ValidationError) as exc_info:
        _validate_strict_int(bad_value, min_value=0, max_value=MAX_SEATS)

    assert exc_info.value.detail["count"] == ["Must be a whole number."]


@pytest.mark.parametrize(
    ("bad_value", "min_v", "max_v", "expected_msg"),
    [
        (-1, 0, MAX_SEATS, "Must be at least 0."),
        (0, 1, INT32_MAX, "Must be at least 1."),
        (MAX_SEATS + 1, 0, MAX_SEATS, f"Must be at most {MAX_SEATS}."),
        (2**31, 1, INT32_MAX, f"Must be at most {INT32_MAX}."),
    ],
)
def test_strict_integer_rejects_below_min_and_above_max(
    bad_value: int,
    min_v: int,
    max_v: int,
    expected_msg: str,
) -> None:
    """Integers outside configured bounds fail with explicit range messages."""
    with pytest.raises(ValidationError) as exc_info:
        _validate_strict_int(bad_value, min_value=min_v, max_value=max_v)

    assert exc_info.value.detail["count"] == [expected_msg]


def test_strict_integer_null_and_missing_use_default_messages() -> None:
    """Missing and null values use standard DRF required/null error messages."""

    class _Box(serializers.Serializer):
        count = StrictIntegerField(min_value=1)

    missing = _Box(data={})
    assert missing.is_valid() is False
    assert missing.errors["count"] == ["This field is required."]

    null_payload = _Box(data={"count": None})
    assert null_payload.is_valid() is False
    assert null_payload.errors["count"] == ["This field may not be null."]


def test_aware_datetime_accepts_z_suffix() -> None:
    """ISO 8601 datetime ending with Z parses to a UTC-aware datetime."""
    field = AwareDateTimeField()
    parsed = field.run_validation("2027-03-01T18:30:00Z")
    assert parsed == datetime(2027, 3, 1, 18, 30, tzinfo=UTC)


def test_aware_datetime_converts_offset_to_utc() -> None:
    """ISO 8601 datetime with numeric offset converts to UTC."""
    field = AwareDateTimeField()
    parsed = field.run_validation("2027-03-01T23:30:00+05:30")
    assert parsed == datetime(2027, 3, 1, 18, 0, tzinfo=UTC)
    assert parsed.utcoffset() == timedelta(0)


def test_aware_datetime_rejects_naive_datetime() -> None:
    """Datetime strings without timezone offset are rejected with offset example."""
    field = AwareDateTimeField()
    with pytest.raises(ValidationError) as exc_info:
        field.run_validation("2027-03-01T18:30:00")

    assert exc_info.value.detail == ["Timezone offset required, for example 2027-03-01T18:30:00Z."]


@pytest.mark.parametrize("bad_value", ["2027-03-01", "nope", 123, None])
def test_aware_datetime_rejects_date_only_garbage_and_non_strings(bad_value) -> None:
    """Date-only strings, garbage text, non-strings, and None are rejected."""
    field = AwareDateTimeField()
    with pytest.raises(ValidationError):
        field.run_validation(bad_value)

    if bad_value in ("nope", 123):
        with pytest.raises(ValidationError) as exc_info:
            field.to_internal_value(bad_value)
        assert exc_info.value.detail == ["Enter a valid ISO 8601 date and time."]


def test_aware_datetime_representation_is_utc_with_z() -> None:
    """to_representation formats datetimes as UTC ISO 8601 ending in Z."""
    field = AwareDateTimeField()
    plus_five_thirty = timezone(timedelta(hours=5, minutes=30))
    dt = datetime(2027, 3, 1, 23, 30, 0, tzinfo=plus_five_thirty)
    assert field.to_representation(dt) == "2027-03-01T18:00:00Z"


@pytest.mark.parametrize(
    "extreme_dt",
    [
        "0001-01-01T00:00:00+05:00",
        "9999-12-31T23:59:59-05:00",
    ],
)
def test_aware_datetime_rejects_utc_conversion_overflow(extreme_dt: str) -> None:
    """Boundary datetimes whose UTC conversion leaves year 1..9999 raise ValidationError."""
    field = AwareDateTimeField()
    with pytest.raises(ValidationError) as exc_info:
        field.run_validation(extreme_dt)

    assert exc_info.value.detail == ["Enter a valid ISO 8601 date and time."]


def test_validators_module_constants() -> None:
    """Shared integer limit constants match specification."""
    assert INT32_MAX == 2_147_483_647
    assert MAX_SEATS == 1_000_000


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("true", True),
        ("TRUE", True),
        (" True ", True),
        ("false", False),
        ("FALSE", False),
        (" False ", False),
    ],
)
def test_query_boolean_accepts_true_false_any_case_and_whitespace(
    raw: str,
    expected: bool,
) -> None:
    """QueryBooleanField accepts trimmed true/false strings in any case."""
    field = QueryBooleanField()
    assert field.run_validation(raw) is expected
    assert field.to_representation(expected) is expected


@pytest.mark.parametrize("bad_value", ["1", "0", "yes", "on", "maybe"])
def test_query_boolean_rejects_other_values(bad_value: str) -> None:
    """QueryBooleanField rejects non-true/false strings with 'Must be true or false.'."""
    field = QueryBooleanField()
    with pytest.raises(ValidationError) as exc_info:
        field.run_validation(bad_value)

    assert exc_info.value.detail == ["Must be true or false."]


def test_strict_date_accepts_iso_date() -> None:
    """StrictDateField accepts standard YYYY-MM-DD strings."""
    field = StrictDateField()
    assert field.run_validation("2027-03-01") == date(2027, 3, 1)


@pytest.mark.parametrize(
    "bad_date",
    [
        "20270301",
        "2027-W09-1",
        "2027/03/01",
        "01-03-2027",
        "2027-02-30",
        "2027-03-01T10:00:00Z",
    ],
)
def test_strict_date_rejects_non_iso_forms(bad_date: str) -> None:
    """StrictDateField rejects compact, week, slash, DMY, invalid-day, and datetime forms."""
    field = StrictDateField()
    with pytest.raises(ValidationError) as exc_info:
        field.run_validation(bad_date)

    assert exc_info.value.detail == ["Enter a valid date in YYYY-MM-DD format."]


@pytest.mark.parametrize("bad_char", ["\x00", "a\x00b", "\ud800", "ok\udfff"])
def test_safe_char_field_rejects_nul_and_lone_surrogates(bad_char: str) -> None:
    """SafeCharField rejects NUL bytes and lone UTF-16 surrogates."""
    field = SafeCharField()
    with pytest.raises(ValidationError) as exc_info:
        field.run_validation(bad_char)
    assert exc_info.value.detail == ["Contains invalid characters."]


def test_safe_char_field_accepts_valid_unicode_and_newlines() -> None:
    """SafeCharField trims surrounding spaces and preserves valid Unicode and newlines."""
    field = SafeCharField()
    assert field.run_validation("  नमस्ते\nWorld  ") == "नमस्ते\nWorld"

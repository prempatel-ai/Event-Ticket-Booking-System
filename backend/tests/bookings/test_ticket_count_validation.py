"""Unit tests for BookRequestSerializer ticket count validation."""

import pytest

from apps.bookings.serializers import BookRequestSerializer
from apps.common.validators import INT32_MAX


@pytest.mark.parametrize("tickets", [1, 2, 100, INT32_MAX])
def test_valid_values_pass(tickets: int) -> None:
    """Positive integers up to INT32_MAX pass ticket validation."""
    serializer = BookRequestSerializer(data={"tickets": tickets})
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data == {"tickets": tickets}


@pytest.mark.parametrize(
    "bad_tickets",
    [0, -1, 1.5, 2.0, "2", "abc", "", True, False, None, [], {}, [2], INT32_MAX + 1],
)
def test_invalid_values_rejected_on_tickets_field(bad_tickets) -> None:
    """Invalid ticket types and out-of-range values fail on tickets."""
    serializer = BookRequestSerializer(data={"tickets": bad_tickets})
    assert not serializer.is_valid()
    assert "tickets" in serializer.errors


@pytest.mark.parametrize(
    ("bad_value", "expected_message"),
    [
        (0, "Must be at least 1."),
        (-1, "Must be at least 1."),
        (True, "Must be a whole number."),
        ("2", "Must be a whole number."),
        (1.5, "Must be a whole number."),
        (INT32_MAX + 1, f"Must be at most {INT32_MAX}."),
    ],
)
def test_error_messages(bad_value, expected_message: str) -> None:
    """Error messages match docs/api.md section 6 strict integer wording."""
    serializer = BookRequestSerializer(data={"tickets": bad_value})
    assert not serializer.is_valid()
    assert [str(msg) for msg in serializer.errors["tickets"]] == [expected_message]


def test_missing_tickets_reports_required() -> None:
    """Omitting tickets returns required field error on tickets."""
    serializer = BookRequestSerializer(data={})
    assert not serializer.is_valid()
    assert "tickets" in serializer.errors


@pytest.mark.parametrize("bad_body", [[1, 2], "tickets=2"])
def test_non_dict_body_reports_non_field_error(bad_body) -> None:
    """Non-object request payloads report non_field_errors."""
    serializer = BookRequestSerializer(data=bad_body)
    assert not serializer.is_valid()
    assert "non_field_errors" in serializer.errors


def test_unknown_fields_ignored() -> None:
    """Extra payload keys such as user, event, or total_price are ignored."""
    serializer = BookRequestSerializer(
        data={"tickets": 3, "user": 99, "event": 77, "total_price": "0.01"}
    )
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data == {"tickets": 3}

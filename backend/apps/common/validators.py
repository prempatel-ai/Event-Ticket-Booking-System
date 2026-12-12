"""Reusable strict DRF fields and boundary constants for numeric and datetime inputs."""

import re
from datetime import UTC, date, datetime
from typing import Any

from django.utils.dateparse import parse_datetime
from rest_framework import serializers

INT32_MAX = 2_147_483_647
MAX_SEATS = 1_000_000
_STRICT_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_INVALID_DATE_MESSAGE = "Enter a valid date in YYYY-MM-DD format."


def has_forbidden_chars(text: str) -> bool:
    """Return True if text contains NUL or any lone UTF-16 surrogate code point."""
    return "\x00" in text or any(0xD800 <= ord(ch) <= 0xDFFF for ch in text)


class SafeCharField(serializers.CharField):
    """CharField rejecting NUL bytes and lone UTF-16 surrogate characters."""

    def to_internal_value(self, data: Any) -> str:
        """Validate string value, length, and forbid NUL/lone-surrogate code points."""
        value = super().to_internal_value(data)
        if has_forbidden_chars(value):
            raise serializers.ValidationError("Contains invalid characters.")
        return value


class StrictIntegerField(serializers.Field):
    """Serializer field accepting only true JSON integers (rejecting bool, float, str)."""

    def __init__(
        self,
        *,
        min_value: int | None = None,
        max_value: int | None = None,
        **kwargs: Any,
    ) -> None:
        """Configure optional inclusive lower and upper integer bounds."""
        self.min_value = min_value
        self.max_value = max_value
        super().__init__(**kwargs)

    def to_internal_value(self, data: Any) -> int:
        """Validate exact Python int type and inclusive min/max bounds."""
        if type(data) is not int:
            raise serializers.ValidationError("Must be a whole number.")
        if self.min_value is not None and data < self.min_value:
            raise serializers.ValidationError(f"Must be at least {self.min_value}.")
        if self.max_value is not None and data > self.max_value:
            raise serializers.ValidationError(f"Must be at most {self.max_value}.")
        return data

    def to_representation(self, value: int) -> int:
        """Return integer unchanged for JSON output."""
        return value


class AwareDateTimeField(serializers.Field):
    """Serializer field requiring timezone-aware ISO 8601 strings and normalizing to UTC."""

    def to_internal_value(self, data: Any) -> datetime:
        """Parse an ISO 8601 datetime string with timezone offset and convert to UTC."""
        parsed = parse_datetime(data) if isinstance(data, str) else None
        if parsed is None:
            raise serializers.ValidationError("Enter a valid ISO 8601 date and time.")
        if parsed.tzinfo is None or parsed.utcoffset() is None:
            raise serializers.ValidationError(
                "Timezone offset required, for example 2027-03-01T18:30:00Z."
            )
        try:
            return parsed.astimezone(UTC)
        except OverflowError as exc:
            raise serializers.ValidationError("Enter a valid ISO 8601 date and time.") from exc

    def to_representation(self, value: datetime) -> str:
        """Serialize a datetime as a UTC ISO 8601 string with a trailing Z."""
        return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


class QueryBooleanField(serializers.Field):
    """Serializer field accepting only 'true' or 'false' query strings."""

    def to_internal_value(self, data: Any) -> bool:
        """Parse case-insensitive, trimmed 'true'/'false' query values."""
        if isinstance(data, str):
            normalized = data.strip().lower()
            if normalized == "true":
                return True
            if normalized == "false":
                return False
        raise serializers.ValidationError("Must be true or false.")

    def to_representation(self, value: bool) -> bool:
        """Return boolean representation."""
        return bool(value)


class StrictDateField(serializers.DateField):
    """DateField accepting strictly YYYY-MM-DD calendar date strings."""

    def to_internal_value(self, data: Any) -> date:
        """Validate strict YYYY-MM-DD format and calendar validity."""
        if not isinstance(data, str) or not _STRICT_DATE_RE.match(data):
            raise serializers.ValidationError(_INVALID_DATE_MESSAGE)
        try:
            return date.fromisoformat(data)
        except ValueError as exc:
            raise serializers.ValidationError(_INVALID_DATE_MESSAGE) from exc

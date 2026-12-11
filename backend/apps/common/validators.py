"""Reusable strict DRF fields and boundary constants for numeric and datetime inputs."""

from datetime import UTC, datetime
from typing import Any

from django.utils.dateparse import parse_datetime
from rest_framework import serializers

INT32_MAX = 2_147_483_647
MAX_SEATS = 1_000_000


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
        if not isinstance(data, str):
            raise serializers.ValidationError("Enter a valid ISO 8601 date and time.")
        parsed = parse_datetime(data)
        if parsed is None:
            raise serializers.ValidationError("Enter a valid ISO 8601 date and time.")
        if parsed.tzinfo is None or parsed.utcoffset() is None:
            raise serializers.ValidationError(
                "Timezone offset required, for example 2027-03-01T18:30:00Z."
            )
        return parsed.astimezone(UTC)

    def to_representation(self, value: datetime) -> str:
        """Serialize a datetime as a UTC ISO 8601 string with a trailing Z."""
        return value.astimezone(UTC).isoformat().replace("+00:00", "Z")

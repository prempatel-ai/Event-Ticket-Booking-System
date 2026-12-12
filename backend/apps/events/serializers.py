"""Serializers for validating event payloads, query params, and formatting responses."""

from collections.abc import Mapping
from decimal import Decimal
from typing import Any

from rest_framework import serializers

from apps.common.clock import get_clock
from apps.common.validators import (
    MAX_SEATS,
    AwareDateTimeField,
    QueryBooleanField,
    SafeCharField,
    StrictDateField,
    StrictIntegerField,
)
from apps.events.constants import (
    CITY_MAX_LENGTH,
    CODE_MAX_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    DUPLICATE_CODE_MESSAGE,
    NAME_MAX_LENGTH,
    STATE_MAX_LENGTH,
    STREET_ADDRESS_MAX_LENGTH,
    Category,
)
from apps.events.models import Event
from apps.events.rules import has_started, is_sold_out, normalize_code


class QueryParamsSerializer(serializers.Serializer):
    """Base serializer for query params treating blank strings as omitted."""

    def to_internal_value(self, data: Mapping[str, Any]) -> dict[str, Any]:
        """Drop blank string parameters so empty query keys behave as absent."""
        cleaned = {
            key: value
            for key, value in data.items()
            if not (isinstance(value, str) and value.strip() == "")
        }
        return super().to_internal_value(cleaned)


class EventListParamsSerializer(QueryParamsSerializer):
    """Query parameter serializer for GET /api/events."""

    include_past = QueryBooleanField(required=False, default=False)


class EventSearchParamsSerializer(QueryParamsSerializer):
    """Query parameter serializer for GET /api/events/search."""

    name = serializers.CharField(max_length=NAME_MAX_LENGTH, trim_whitespace=True, required=False)
    venue = serializers.CharField(max_length=NAME_MAX_LENGTH, trim_whitespace=True, required=False)
    category = serializers.ChoiceField(choices=Category.choices, required=False)
    date_from = StrictDateField(required=False)
    date_to = StrictDateField(required=False)
    min_price = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0"), required=False
    )
    max_price = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0"), required=False
    )
    include_past = QueryBooleanField(required=False, default=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        """Validate cross-field bounds for date and price ranges."""
        errors: dict[str, list[str]] = {}
        date_from = attrs.get("date_from")
        date_to = attrs.get("date_to")
        if date_from is not None and date_to is not None and date_from > date_to:
            errors["date_to"] = ["Must not be before date_from."]

        min_price = attrs.get("min_price")
        max_price = attrs.get("max_price")
        if min_price is not None and max_price is not None and min_price > max_price:
            errors["max_price"] = ["Must not be less than min_price."]

        if errors:
            raise serializers.ValidationError(errors)
        return attrs


class EventWriteSerializer(serializers.Serializer):
    """Validate and normalize event create/update payloads without mutating DB directly."""

    code = SafeCharField(max_length=CODE_MAX_LENGTH, trim_whitespace=True, required=False)
    name = SafeCharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    description = SafeCharField(
        max_length=DESCRIPTION_MAX_LENGTH,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=True,
    )
    venue = SafeCharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    street_address = SafeCharField(
        max_length=STREET_ADDRESS_MAX_LENGTH,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=True,
    )
    city = SafeCharField(
        max_length=CITY_MAX_LENGTH,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=True,
    )
    state = SafeCharField(
        max_length=STATE_MAX_LENGTH,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=True,
    )
    category = serializers.ChoiceField(choices=Category.choices)
    starts_at = AwareDateTimeField()
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0"),
    )
    seats_available = StrictIntegerField(min_value=0, max_value=MAX_SEATS)

    def _code_taken(self, value: str) -> bool:
        """Check whether another event already uses the normalized code."""
        queryset = Event.objects.filter(code=value)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        return queryset.exists()

    def validate_code(self, value: str) -> str:
        """Normalize event code and enforce case-insensitive uniqueness."""
        normalized = normalize_code(value)
        if self._code_taken(normalized):
            raise serializers.ValidationError(DUPLICATE_CODE_MESSAGE)
        return normalized


class RejectedField(serializers.Field):
    """Serializer field that rejects any non-null input with a fixed message."""

    default_error_messages = {"rejected": "Cannot be changed here. Use add-seats."}

    def to_internal_value(self, data: Any) -> Any:
        """Reject any supplied value on this endpoint."""
        self.fail("rejected")


class EventUpdateSerializer(EventWriteSerializer):
    """Full-replace serializer for PUT /api/events/{id}, disallowing seats_available."""

    seats_available = RejectedField(required=False)


class AddSeatsSerializer(serializers.Serializer):
    """Request serializer for POST /api/events/{id}/add-seats."""

    seats = StrictIntegerField(min_value=1, max_value=MAX_SEATS)


class EventSerializer(serializers.ModelSerializer):
    """Read-only serializer matching the public Event API contract."""

    starts_at = AwareDateTimeField(read_only=True)
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    has_started = serializers.SerializerMethodField()
    is_sold_out = serializers.SerializerMethodField()

    class Meta:
        """Exact fields and order defined in docs/api.md section 4."""

        model = Event
        fields = [
            "id",
            "code",
            "name",
            "description",
            "venue",
            "street_address",
            "city",
            "state",
            "category",
            "starts_at",
            "ticket_price",
            "seats_available",
            "has_started",
            "is_sold_out",
        ]
        read_only_fields = fields

    def get_has_started(self, obj: Event) -> bool:
        """Compute whether the event has started against the active clock."""
        return has_started(obj.starts_at, get_clock().now())

    def get_is_sold_out(self, obj: Event) -> bool:
        """Compute whether the event has zero remaining seats."""
        return is_sold_out(obj.seats_available)

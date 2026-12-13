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
    PERFORMER_NAME_MAX_LENGTH,
    PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH,
    STATE_MAX_LENGTH,
    STREET_ADDRESS_MAX_LENGTH,
    Category,
    PerformerRole,
)
from apps.events.models import Event, EventImage, EventPerformer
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
    city = serializers.CharField(max_length=CITY_MAX_LENGTH, trim_whitespace=True, required=False)
    q = serializers.CharField(max_length=NAME_MAX_LENGTH, trim_whitespace=True, required=False)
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


def _optional_text_field(max_length: int) -> SafeCharField:
    """Build an optional trimmed text field defaulting to empty string."""
    return SafeCharField(
        max_length=max_length,
        allow_blank=True,
        required=False,
        default="",
        trim_whitespace=True,
    )


MAX_LINEUP_MEMBERS = 12


class StrictSafeCharField(SafeCharField):
    """SafeCharField that rejects non-string values such as ints or booleans."""

    def to_internal_value(self, data: Any) -> str:
        """Require a str before delegating to SafeCharField trimming/validation."""
        if not isinstance(data, str):
            raise serializers.ValidationError("Must be a string.")
        return super().to_internal_value(data)


class LineupItemSerializer(serializers.Serializer):
    """Serializer for inline lineup members in event create and PUT payloads."""

    name = StrictSafeCharField(
        max_length=PERFORMER_NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    role = StrictSafeCharField(
        required=False,
        default=PerformerRole.PERFORMER,
        trim_whitespace=True,
        allow_blank=False,
    )
    description = StrictSafeCharField(
        source="short_description",
        max_length=PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH,
        required=False,
        default="",
        allow_blank=True,
        trim_whitespace=True,
    )

    def validate_role(self, value: str) -> str:
        """Normalize role casing and enforce PerformerRole choices."""
        normalized = value.strip().lower()
        if normalized not in PerformerRole.values:
            valid = ", ".join(PerformerRole.values)
            raise serializers.ValidationError(f"Invalid role. Expected one of: {valid}.")
        return normalized


class EventWriteSerializer(serializers.Serializer):
    """Validate and normalize event create/update payloads without mutating DB directly."""

    code = SafeCharField(max_length=CODE_MAX_LENGTH, trim_whitespace=True, required=False)
    name = SafeCharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    description = _optional_text_field(DESCRIPTION_MAX_LENGTH)
    venue = SafeCharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    street_address = _optional_text_field(STREET_ADDRESS_MAX_LENGTH)
    city = _optional_text_field(CITY_MAX_LENGTH)
    state = _optional_text_field(STATE_MAX_LENGTH)
    category = serializers.ChoiceField(choices=Category.choices)
    starts_at = AwareDateTimeField()
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0"),
    )
    seats_available = StrictIntegerField(min_value=0, max_value=MAX_SEATS)
    lineup = serializers.ListField(
        child=LineupItemSerializer(),
        max_length=MAX_LINEUP_MEMBERS,
        required=False,
        allow_null=False,
    )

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


class EventCheckInToggleSerializer(serializers.Serializer):
    """Request serializer for POST /api/events/{id}/check-in."""

    open = serializers.BooleanField(default=True, required=False)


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
            "check_in_open",
            "check_in_started_at",
        ]
        read_only_fields = fields

    def get_has_started(self, obj: Event) -> bool:
        """Compute whether the event has started against the active clock."""
        return has_started(obj.starts_at, get_clock().now())

    def get_is_sold_out(self, obj: Event) -> bool:
        """Compute whether the event has zero remaining seats."""
        return is_sold_out(obj.seats_available)


class EventImageSerializer(serializers.ModelSerializer):
    """Read-only serializer for EventImage metadata and download URL."""

    url = serializers.SerializerMethodField()

    class Meta:
        """Metadata fields exposed for gallery images without binary bytes."""

        model = EventImage
        fields = [
            "id",
            "content_type",
            "filename",
            "size_bytes",
            "is_cover",
            "sort_order",
            "url",
        ]
        read_only_fields = fields

    def get_url(self, obj: EventImage) -> str:
        """Return the relative API URL serving the image bytes."""
        return f"/api/events/{obj.event_id}/images/{obj.id}"


class EventImageUploadSerializer(serializers.Serializer):
    """Multipart upload serializer requiring a single image file field."""

    image = serializers.FileField(required=True, allow_empty_file=True)


class EventPerformerSerializer(serializers.ModelSerializer):
    """Read-only serializer for EventPerformer lineup entries."""

    has_photo = serializers.SerializerMethodField()
    photo_url = serializers.SerializerMethodField()

    class Meta:
        """Lineup fields exposed publicly without loading binary photo_data."""

        model = EventPerformer
        fields = [
            "id",
            "name",
            "role",
            "short_description",
            "has_photo",
            "photo_url",
            "sort_order",
        ]
        read_only_fields = fields

    def get_has_photo(self, obj: EventPerformer) -> bool:
        """Return True when the performer has a stored photo based on deferred-safe metadata."""
        return obj.photo_size_bytes is not None

    def get_photo_url(self, obj: EventPerformer) -> str | None:
        """Return the photo endpoint URL if a photo exists, otherwise None."""
        if obj.photo_size_bytes is None:
            return None
        return f"/api/events/{obj.event_id}/lineup/{obj.id}/photo"


class EventDetailSerializer(EventSerializer):
    """Read-only detail serializer extending EventSerializer with ordered lineup."""

    lineup = EventPerformerSerializer(many=True, read_only=True)

    class Meta(EventSerializer.Meta):
        """Event fields in exact order followed by lineup."""

        fields = [*EventSerializer.Meta.fields, "lineup"]
        read_only_fields = fields


class EventPerformerWriteSerializer(serializers.Serializer):
    """Validate performer creation and update payloads (JSON or multipart)."""

    name = SafeCharField(
        max_length=PERFORMER_NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    role = serializers.ChoiceField(choices=PerformerRole.choices)
    short_description = _optional_text_field(PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH)
    photo = serializers.FileField(required=False, allow_null=True, allow_empty_file=True)
    remove_photo = serializers.BooleanField(required=False, default=False)

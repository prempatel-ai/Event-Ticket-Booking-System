"""Serializers for validating event write payloads and formatting event responses."""

from decimal import Decimal

from rest_framework import serializers

from apps.common.clock import get_clock
from apps.common.validators import MAX_SEATS, AwareDateTimeField, StrictIntegerField
from apps.events.constants import (
    CODE_MAX_LENGTH,
    DUPLICATE_CODE_MESSAGE,
    NAME_MAX_LENGTH,
    Category,
)
from apps.events.models import Event
from apps.events.rules import has_started, is_sold_out, normalize_code


class EventWriteSerializer(serializers.Serializer):
    """Validate and normalize event create/update payloads without mutating DB directly."""

    code = serializers.CharField(max_length=CODE_MAX_LENGTH, trim_whitespace=True)
    name = serializers.CharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    venue = serializers.CharField(
        max_length=NAME_MAX_LENGTH,
        trim_whitespace=True,
        allow_blank=False,
    )
    category = serializers.ChoiceField(choices=Category.choices)
    starts_at = AwareDateTimeField()
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0"),
    )
    seats_available = StrictIntegerField(min_value=0, max_value=MAX_SEATS)

    def validate_code(self, value: str) -> str:
        """Normalize event code and enforce case-insensitive uniqueness."""
        normalized = normalize_code(value)
        queryset = Event.objects.filter(code=normalized)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(DUPLICATE_CODE_MESSAGE)
        return normalized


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
            "venue",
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

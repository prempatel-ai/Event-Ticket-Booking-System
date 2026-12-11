"""Serializers for validating event write payloads."""

from decimal import Decimal

from rest_framework import serializers

from apps.common.validators import MAX_SEATS, AwareDateTimeField, StrictIntegerField
from apps.events.constants import (
    CODE_MAX_LENGTH,
    DUPLICATE_CODE_MESSAGE,
    NAME_MAX_LENGTH,
    Category,
)
from apps.events.models import Event
from apps.events.rules import normalize_code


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

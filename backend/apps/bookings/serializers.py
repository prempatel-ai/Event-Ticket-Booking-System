"""Serializers for validating booking requests."""

from rest_framework import serializers

from apps.common.validators import INT32_MAX, StrictIntegerField


class BookRequestSerializer(serializers.Serializer):
    """Request serializer for POST /api/events/{id}/book."""

    tickets = StrictIntegerField(min_value=1, max_value=INT32_MAX)

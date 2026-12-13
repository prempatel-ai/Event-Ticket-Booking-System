"""Serializers for validating booking requests and formatting booking responses."""

from rest_framework import serializers

from apps.bookings.models import Booking, UserNotification
from apps.bookings.rules import can_cancel
from apps.common.clock import get_clock
from apps.common.validators import INT32_MAX, AwareDateTimeField, StrictIntegerField
from apps.events.models import Event


class BookRequestSerializer(serializers.Serializer):
    """Request serializer for POST /api/events/{id}/book."""

    tickets = StrictIntegerField(min_value=1, max_value=INT32_MAX)


class PaymentVerifySerializer(serializers.Serializer):
    """Request serializer for POST /api/events/{id}/payment/verify."""

    tickets = StrictIntegerField(min_value=1, max_value=INT32_MAX)
    razorpay_order_id = serializers.CharField(max_length=64, trim_whitespace=True)
    razorpay_payment_id = serializers.CharField(max_length=64, trim_whitespace=True)
    razorpay_signature = serializers.CharField(max_length=128, trim_whitespace=True)


class EventSummarySerializer(serializers.ModelSerializer):
    """Compact read-only event summary embedded in booking responses."""

    starts_at = AwareDateTimeField(read_only=True)

    class Meta:
        """Exact fields exposed in booking.event per docs/api.md section 5."""

        model = Event
        fields = ["id", "code", "name", "venue", "starts_at"]


class BookingSerializer(serializers.ModelSerializer):
    """Read-only booking serializer matching docs/api.md section 5."""

    event = EventSummarySerializer(read_only=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    total_price = serializers.DecimalField(max_digits=20, decimal_places=2, read_only=True)
    booked_at = AwareDateTimeField(read_only=True)
    cancelled_at = AwareDateTimeField(read_only=True, allow_null=True)
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        """Exact fields and order matching docs/api.md section 5."""

        model = Booking
        fields = [
            "id",
            "reference",
            "event",
            "tickets",
            "unit_price",
            "total_price",
            "status",
            "booked_at",
            "cancelled_at",
            "can_cancel",
        ]

    def get_can_cancel(self, obj: Booking) -> bool:
        """Compute cancellability against the injected clock at serialization time."""
        return can_cancel(obj.status, obj.event.starts_at, get_clock().now())


class AdminBookingSerializer(BookingSerializer):
    """Staff-only booking serializer including guest name, email, and gate check-in."""

    user_name = serializers.CharField(source="user.name", read_only=True)
    user_email = serializers.CharField(source="user.email", read_only=True)
    checked_in_at = AwareDateTimeField(read_only=True, allow_null=True)
    checked_in_gate = serializers.CharField(read_only=True)

    class Meta(BookingSerializer.Meta):
        fields = [
            *BookingSerializer.Meta.fields,
            "user_name",
            "user_email",
            "checked_in_at",
            "checked_in_gate",
            "payment_provider",
            "payment_order_id",
            "payment_id",
            "payment_status",
        ]


class UserNotificationSerializer(serializers.ModelSerializer):
    """Read-only serializer for per-user notifications."""

    isRead = serializers.BooleanField(source="is_read", read_only=True)
    createdAt = AwareDateTimeField(source="created_at", read_only=True)

    class Meta:
        model = UserNotification
        fields = ["id", "title", "message", "kind", "isRead", "createdAt"]

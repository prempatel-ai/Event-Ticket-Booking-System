"""Booking model and database-level invariants."""

from django.conf import settings
from django.db import models
from django.db.models import (
    CheckConstraint,
    DecimalField,
    ExpressionWrapper,
    F,
    Index,
    Q,
    UniqueConstraint,
)

from apps.bookings.constants import (
    REFERENCE_MAX_LENGTH,
    REFERENCE_REGEX,
    REFERENCE_UNIQUE_CONSTRAINT,
    Status,
)


class Booking(models.Model):
    """Snapshot of a user's ticket reservation for an event."""

    Status = Status

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    event = models.ForeignKey(
        "events.Event",
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    tickets = models.IntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=20, decimal_places=2)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.CONFIRMED,
    )
    booked_at = models.DateTimeField()
    cancelled_at = models.DateTimeField(null=True, blank=True)
    reference = models.CharField(max_length=REFERENCE_MAX_LENGTH)

    class Meta:
        """Database CHECK constraints and user-bookings lookup index."""

        constraints = [
            CheckConstraint(
                condition=Q(tickets__gte=1),
                name="bookings_booking_tickets_positive",
            ),
            CheckConstraint(
                condition=Q(
                    total_price=ExpressionWrapper(
                        F("unit_price") * F("tickets"),
                        output_field=DecimalField(max_digits=20, decimal_places=2),
                    )
                ),
                name="bookings_booking_total_matches",
            ),
            CheckConstraint(
                condition=Q(status__in=Status.values),
                name="bookings_booking_status_valid",
            ),
            CheckConstraint(
                condition=(
                    Q(status=Status.CANCELLED, cancelled_at__isnull=False)
                    | (~Q(status=Status.CANCELLED) & Q(cancelled_at__isnull=True))
                ),
                name="bookings_booking_cancelled_at_consistent",
            ),
            CheckConstraint(
                condition=Q(unit_price__gte=0),
                name="bookings_booking_unit_price_non_negative",
            ),
            UniqueConstraint(
                fields=["reference"],
                name=REFERENCE_UNIQUE_CONSTRAINT,
            ),
            CheckConstraint(
                condition=Q(reference__regex=REFERENCE_REGEX),
                name="bookings_booking_reference_format",
            ),
        ]
        indexes = [
            Index(fields=["user", "-booked_at"], name="bookings_user_booked_idx"),
        ]

    def __str__(self) -> str:
        """Return compact representation without querying related rows."""
        return f"Booking {self.pk} ({self.status})"

"""Event database model and PostgreSQL-enforced invariants."""

from django.db import models
from django.db.models import Q
from django.db.models.functions import Trim, Upper

from apps.events.constants import (
    CITY_MAX_LENGTH,
    CODE_MAX_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    NAME_MAX_LENGTH,
    STATE_MAX_LENGTH,
    STREET_ADDRESS_MAX_LENGTH,
    Category,
)
from apps.events.rules import normalize_code


class Event(models.Model):
    """Ticketed event with database-level price, seat, and code invariants."""

    code = models.CharField(max_length=CODE_MAX_LENGTH)
    name = models.CharField(max_length=NAME_MAX_LENGTH)
    description = models.CharField(max_length=DESCRIPTION_MAX_LENGTH, blank=True, default="")
    venue = models.CharField(max_length=NAME_MAX_LENGTH)
    street_address = models.CharField(max_length=STREET_ADDRESS_MAX_LENGTH, blank=True, default="")
    city = models.CharField(max_length=CITY_MAX_LENGTH, blank=True, default="")
    state = models.CharField(max_length=STATE_MAX_LENGTH, blank=True, default="")
    category = models.CharField(max_length=20, choices=Category.choices)
    starts_at = models.DateTimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2)
    seats_available = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        """Ordering, indexes, and DB constraints for Event."""

        ordering = ["starts_at", "id"]
        indexes = [
            models.Index(fields=["starts_at"], name="events_event_starts_at_idx"),
        ]
        constraints = [
            models.UniqueConstraint(fields=["code"], name="events_event_code_uniq"),
            models.CheckConstraint(
                condition=Q(seats_available__gte=0),
                name="events_event_seats_non_negative",
            ),
            models.CheckConstraint(
                condition=Q(ticket_price__gte=0),
                name="events_event_price_non_negative",
            ),
            models.CheckConstraint(
                condition=~Q(code=""),
                name="events_event_code_not_empty",
            ),
            models.CheckConstraint(
                condition=Q(code=Upper(Trim("code"))),
                name="events_event_code_normalized",
            ),
        ]

    def save(self, *args, **kwargs) -> None:
        """Normalize event code before persisting."""
        if self.code is not None:
            self.code = normalize_code(self.code)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        """Return '<CODE>: <name>' representation."""
        return f"{self.code}: {self.name}"

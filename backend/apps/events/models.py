"""Event database model and PostgreSQL-enforced invariants."""

from django.db import models
from django.db.models import Q
from django.db.models.functions import Trim, Upper

from apps.events.constants import (
    ALLOWED_IMAGE_CONTENT_TYPES,
    CITY_MAX_LENGTH,
    CODE_MAX_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    MAX_IMAGE_BYTES,
    NAME_MAX_LENGTH,
    PERFORMER_NAME_MAX_LENGTH,
    PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH,
    STATE_MAX_LENGTH,
    STREET_ADDRESS_MAX_LENGTH,
    Category,
    PerformerRole,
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
    check_in_open = models.BooleanField(default=False)
    check_in_started_at = models.DateTimeField(null=True, blank=True)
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


class EventImage(models.Model):
    """Binary event photo stored in PostgreSQL with DB-enforced size, type, and single cover."""

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name="images",
    )
    data = models.BinaryField()
    content_type = models.CharField(max_length=20)
    filename = models.CharField(max_length=255, blank=True, default="")
    size_bytes = models.PositiveIntegerField()
    is_cover = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        """Ordering, index, and cover/type/size constraints for EventImage."""

        ordering = ["sort_order", "id"]
        indexes = [
            models.Index(fields=["event", "sort_order"], name="events_eventimage_evt_sort_idx"),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["event"],
                condition=Q(is_cover=True),
                name="events_eventimage_single_cover",
            ),
            models.CheckConstraint(
                condition=Q(content_type__in=ALLOWED_IMAGE_CONTENT_TYPES),
                name="events_eventimage_valid_type",
            ),
            models.CheckConstraint(
                condition=Q(size_bytes__gt=0, size_bytes__lte=MAX_IMAGE_BYTES),
                name="events_eventimage_valid_size",
            ),
        ]

    def __str__(self) -> str:
        """Return compact description of the event image."""
        return f"EventImage {self.pk} for event {self.event_id}"


class EventPerformer(models.Model):
    """Lineup entry for an event with role, short bio, and optional PostgreSQL photo."""

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name="lineup",
    )
    name = models.CharField(max_length=PERFORMER_NAME_MAX_LENGTH)
    role = models.CharField(max_length=30, choices=PerformerRole.choices)
    short_description = models.CharField(
        max_length=PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH,
        blank=True,
        default="",
    )
    photo_data = models.BinaryField(null=True, blank=True)
    photo_content_type = models.CharField(max_length=20, blank=True, default="")
    photo_size_bytes = models.PositiveIntegerField(null=True, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        """Ordering, index, and photo consistency constraints for EventPerformer."""

        ordering = ["sort_order", "id"]
        indexes = [
            models.Index(fields=["event", "sort_order"], name="events_performer_evt_sort_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(name=""),
                name="events_performer_name_not_empty",
            ),
            models.CheckConstraint(
                condition=(
                    Q(
                        photo_data__isnull=True,
                        photo_content_type="",
                        photo_size_bytes__isnull=True,
                    )
                    | Q(
                        photo_data__isnull=False,
                        photo_content_type__in=ALLOWED_IMAGE_CONTENT_TYPES,
                        photo_size_bytes__gt=0,
                        photo_size_bytes__lte=MAX_IMAGE_BYTES,
                    )
                ),
                name="events_performer_valid_photo",
            ),
        ]

    def __str__(self) -> str:
        """Return '<name> (<role>)' representation."""
        return f"{self.name} ({self.role})"

"""Shared constants for booking models and rules."""

from django.db import models


class Status(models.TextChoices):
    """Fixed set of booking lifecycle statuses."""

    CONFIRMED = "confirmed", "Confirmed"
    CANCELLED = "cancelled", "Cancelled"


REFERENCE_PREFIX = "EVT-"
REFERENCE_SUFFIX_LENGTH = 6
REFERENCE_MAX_LENGTH = 10
REFERENCE_REGEX = r"^EVT-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$"
REFERENCE_UNIQUE_CONSTRAINT = "bookings_booking_reference_uniq"

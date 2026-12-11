"""Shared constants for booking models and rules."""

from django.db import models


class Status(models.TextChoices):
    """Fixed set of booking lifecycle statuses."""

    CONFIRMED = "confirmed", "Confirmed"
    CANCELLED = "cancelled", "Cancelled"

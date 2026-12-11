"""Shared constants for event models and validation."""

from django.db import models

CODE_MAX_LENGTH = 32
NAME_MAX_LENGTH = 200
DUPLICATE_CODE_MESSAGE = "An event with this code already exists."


class Category(models.TextChoices):
    """Fixed set of allowed event categories."""

    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"

"""Shared constants for event models and validation."""

from django.db import models

CODE_MAX_LENGTH = 32
NAME_MAX_LENGTH = 200
DESCRIPTION_MAX_LENGTH = 500
STREET_ADDRESS_MAX_LENGTH = 200
CITY_MAX_LENGTH = 100
STATE_MAX_LENGTH = 100
PERFORMER_NAME_MAX_LENGTH = 150
PERFORMER_SHORT_DESCRIPTION_MAX_LENGTH = 160
MAX_EVENT_IMAGES = 6
MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_CONTENT_TYPES: tuple[str, ...] = (
    "image/jpeg",
    "image/png",
    "image/webp",
)
INT32_MAX = 2_147_483_647
INT64_MAX = 9_223_372_036_854_775_807
DUPLICATE_CODE_MESSAGE = "An event with this code already exists."


def is_valid_pk(pk: int) -> bool:
    """Return True if pk fits in a positive signed 64-bit PostgreSQL bigint."""
    return 1 <= pk <= INT64_MAX


class Category(models.TextChoices):
    """Fixed set of allowed event categories."""

    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"
    COMEDY = "comedy", "Comedy"
    MOVIE = "movie", "Movie"


class PerformerRole(models.TextChoices):
    """Fixed set of allowed roles for lineup performers."""

    HEADLINER = "headliner", "Headliner"
    OPENING_ACT = "opening_act", "Opening act"
    GUEST = "guest", "Special guest"
    HOST = "host", "Host"
    SPEAKER = "speaker", "Speaker"
    PERFORMER = "performer", "Performer"

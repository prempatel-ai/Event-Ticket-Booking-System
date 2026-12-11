"""App configuration for the bookings app."""

from django.apps import AppConfig


class BookingsConfig(AppConfig):
    """Django AppConfig for bookings."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.bookings"

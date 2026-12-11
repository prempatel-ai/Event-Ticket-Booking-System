"""App configuration for the events app."""

from django.apps import AppConfig


class EventsConfig(AppConfig):
    """Django AppConfig for events."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.events"

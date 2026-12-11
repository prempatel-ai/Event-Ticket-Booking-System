"""App configuration for the common app."""

from django.apps import AppConfig


class CommonConfig(AppConfig):
    """Django AppConfig for shared common utilities."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.common"

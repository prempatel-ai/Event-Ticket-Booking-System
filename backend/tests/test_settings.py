"""Tests for Django environment-driven configuration and PostgreSQL setup."""

import importlib

import pytest
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import connection

import config.settings


@pytest.fixture
def reload_settings(monkeypatch: pytest.MonkeyPatch):
    """Reload config.settings under modified env and restore it on teardown."""

    def _reload():
        return importlib.reload(config.settings)

    yield _reload
    monkeypatch.undo()
    importlib.reload(config.settings)


@pytest.mark.django_db
def test_database_is_postgresql() -> None:
    """Default database connection must use PostgreSQL."""
    assert connection.vendor == "postgresql"


def test_settings_use_utc_and_tz_aware() -> None:
    """Django must enforce timezone-aware UTC datetimes."""
    assert settings.USE_TZ is True
    assert settings.TIME_ZONE == "UTC"


def test_auth_user_model_is_accounts_user() -> None:
    """Custom email-based user model must be configured from the start."""
    assert settings.AUTH_USER_MODEL == "accounts.User"


def test_missing_database_url_raises_improperly_configured(
    monkeypatch: pytest.MonkeyPatch,
    reload_settings,
) -> None:
    """Missing DATABASE_URL must fail loudly without falling back to SQLite."""
    monkeypatch.setattr("dotenv.load_dotenv", lambda *args, **kwargs: False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(ImproperlyConfigured):
        reload_settings()


def test_debug_false_requires_secret_key(
    monkeypatch: pytest.MonkeyPatch,
    reload_settings,
) -> None:
    """Running with DEBUG=False without SECRET_KEY must raise ImproperlyConfigured."""
    monkeypatch.setattr("dotenv.load_dotenv", lambda *args, **kwargs: False)
    monkeypatch.setenv("DATABASE_URL", "postgres://tickets:tickets@localhost:5432/tickets")
    monkeypatch.setenv("DEBUG", "False")
    monkeypatch.delenv("SECRET_KEY", raising=False)

    with pytest.raises(ImproperlyConfigured):
        reload_settings()


def test_cors_and_allowed_hosts_read_from_env(
    monkeypatch: pytest.MonkeyPatch,
    reload_settings,
) -> None:
    """Comma-separated host and CORS lists must be trimmed with empty items dropped."""
    monkeypatch.setattr("dotenv.load_dotenv", lambda *args, **kwargs: False)
    monkeypatch.setenv("DATABASE_URL", "postgres://tickets:tickets@localhost:5432/tickets")
    monkeypatch.setenv("ALLOWED_HOSTS", " example.com , , api.example.com ")
    monkeypatch.setenv(
        "CORS_ALLOWED_ORIGINS",
        "https://app.example.com, , https://admin.example.com ",
    )

    reloaded = reload_settings()

    assert reloaded.ALLOWED_HOSTS == ["example.com", "api.example.com"]
    assert reloaded.CORS_ALLOWED_ORIGINS == [
        "https://app.example.com",
        "https://admin.example.com",
    ]

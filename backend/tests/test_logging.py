"""Tests for production stdout logging and secret redaction (Phase 8 Part B)."""

import logging
import os

import pytest

from tests.factories import make_user
from tests.helpers_settings import load_settings

STRONG_KEY = "prod-key-" + "a1b2c3d4e5f6g7h8" * 4
DEFAULT_DB_URL = os.environ.get(
    "DATABASE_URL",
    "postgres://tickets:tickets@localhost:5432/tickets",
)


def _prod_env(**overrides: str) -> dict[str, str]:
    """Build a minimal production environment dict for LOGGING inspection."""
    env = {
        "DEBUG": "False",
        "SECRET_KEY": STRONG_KEY,
        "DATABASE_URL": DEFAULT_DB_URL,
        "ALLOWED_HOSTS": "tickets.example.com",
    }
    env.update(overrides)
    return env


def test_logging_config_has_console_handler_without_debug_filter() -> None:
    """LOGGING defines a stdout console handler with timestamp format and no debug filter."""
    data = load_settings(_prod_env(), ["LOGGING"])
    logging_cfg = data["LOGGING"]
    assert isinstance(logging_cfg, dict)

    console = logging_cfg["handlers"]["console"]
    assert console["class"] == "logging.StreamHandler"
    assert console["stream"] == "ext://sys.stdout"
    assert console.get("filters", []) == []

    fmt_name = console["formatter"]
    fmt_string = logging_cfg["formatters"][fmt_name]["format"]
    assert "asctime" in fmt_string
    assert "levelname" in fmt_string
    assert "message" in fmt_string


def test_log_level_comes_from_env_with_info_default() -> None:
    """LOG_LEVEL defaults to INFO and honors overrides across handlers and loggers."""
    default_cfg = load_settings(_prod_env(), ["LOGGING"])["LOGGING"]
    assert default_cfg["handlers"]["console"]["level"] == "INFO"
    assert default_cfg["loggers"]["apps"]["level"] == "INFO"

    debug_cfg = load_settings(_prod_env(LOG_LEVEL="WARNING"), ["LOGGING"])["LOGGING"]
    assert debug_cfg["handlers"]["console"]["level"] == "WARNING"
    assert debug_cfg["loggers"]["django"]["level"] == "WARNING"
    assert debug_cfg["loggers"]["django.request"]["level"] == "WARNING"
    assert debug_cfg["loggers"]["apps"]["level"] == "WARNING"


def test_logger_names_cover_apps_namespace() -> None:
    """LOGGING configures django, django.request, and apps loggers pointing to console."""
    logging_cfg = load_settings(_prod_env(), ["LOGGING"])["LOGGING"]
    loggers = logging_cfg["loggers"]
    for name in ("django", "django.request", "apps"):
        assert name in loggers
        assert "console" in loggers[name]["handlers"]


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_unhandled_exception_logs_traceback_at_error_level_and_response_has_no_traceback(
    api_client_no_raise,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Unhandled exceptions log tracebacks to django.request while returning a clean 500 JSON."""
    with caplog.at_level(logging.ERROR):
        response = api_client_no_raise.get("/api/test/boom")

    assert response.status_code == 500
    body = response.content.decode("utf-8")
    assert "Traceback" not in body
    assert "internal secret boom" not in body

    error_records = [rec for rec in caplog.records if rec.levelno >= logging.ERROR]
    assert error_records
    assert any(rec.exc_info is not None for rec in error_records)


@pytest.mark.django_db
def test_login_request_does_not_log_password(
    api_client_no_raise,
    caplog: pytest.LogCaptureFixture,
) -> None:
    """Login attempts (valid and invalid) never record passwords in any log record."""
    secret_pw = "UltraRecognizableSecret!987654"
    make_user(email="log-check@example.com", password=secret_pw)

    with caplog.at_level(logging.DEBUG):
        ok_resp = api_client_no_raise.post(
            "/api/auth/login",
            {"email": "log-check@example.com", "password": secret_pw},
            format="json",
        )
        bad_resp = api_client_no_raise.post(
            "/api/auth/login",
            {"email": "log-check@example.com", "password": f"{secret_pw}-wrong"},
            format="json",
        )

    assert ok_resp.status_code == 200
    assert bad_resp.status_code == 401
    for record in caplog.records:
        assert secret_pw not in record.getMessage()
        assert secret_pw not in (record.exc_text or "")

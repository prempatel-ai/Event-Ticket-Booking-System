"""Production-readiness tests for config.settings via isolated subprocesses (T8.1)."""

import os

import pytest

from tests.helpers_settings import SettingsLoadError, load_settings, run_manage

STRONG_KEY = "prod-key-" + "a1b2c3d4e5f6g7h8" * 4
DEFAULT_DB_URL = os.environ.get(
    "DATABASE_URL",
    "postgres://tickets:tickets@localhost:5432/tickets",
)


def _prod_env(**overrides: str) -> dict[str, str]:
    """Build a baseline production environment dict with optional overrides."""
    env = {
        "DEBUG": "False",
        "SECRET_KEY": STRONG_KEY,
        "DATABASE_URL": DEFAULT_DB_URL,
        "ALLOWED_HOSTS": "tickets.example.com",
    }
    env.update(overrides)
    return env


def test_debug_defaults_to_false() -> None:
    """When DEBUG is omitted, it defaults safely to False."""
    data = load_settings(
        {"SECRET_KEY": STRONG_KEY, "DATABASE_URL": DEFAULT_DB_URL},
        ["DEBUG"],
    )
    assert data["DEBUG"] is False


def test_secret_key_required_when_debug_false() -> None:
    """Missing SECRET_KEY with DEBUG=False raises ImproperlyConfigured."""
    with pytest.raises(SettingsLoadError, match="ImproperlyConfigured"):
        load_settings({"DEBUG": "False", "DATABASE_URL": DEFAULT_DB_URL}, ["SECRET_KEY"])


def test_secret_key_too_short_rejected() -> None:
    """SECRET_KEY shorter than 32 chars in production raises ImproperlyConfigured."""
    with pytest.raises(SettingsLoadError, match="ImproperlyConfigured"):
        load_settings(_prod_env(SECRET_KEY="short-key-under-32"), ["SECRET_KEY"])


def test_secret_key_with_django_insecure_prefix_rejected() -> None:
    """SECRET_KEY starting with django-insecure fails in production even if long."""
    insecure_long = "django-insecure-" + "x9y8z7w6" * 8
    with pytest.raises(SettingsLoadError, match="ImproperlyConfigured"):
        load_settings(_prod_env(SECRET_KEY=insecure_long), ["SECRET_KEY"])


def test_development_secret_key_default_only_when_debug_true() -> None:
    """DEBUG=True provides a dev fallback SECRET_KEY when omitted; DEBUG=False fails."""
    data = load_settings(
        {"DEBUG": "True", "DATABASE_URL": DEFAULT_DB_URL},
        ["DEBUG", "SECRET_KEY"],
    )
    assert data["DEBUG"] is True
    assert data["SECRET_KEY"].startswith("django-insecure-")


def test_database_url_required_and_never_falls_back_to_sqlite() -> None:
    """Missing DATABASE_URL fails with ImproperlyConfigured rather than SQLite fallback."""
    with pytest.raises(SettingsLoadError, match="ImproperlyConfigured"):
        load_settings({"DEBUG": "True"}, ["DATABASES"])


def test_db_ssl_require_flag_sets_sslmode_require() -> None:
    """DB_SSL_REQUIRE=True configures PostgreSQL sslmode=require."""
    data = load_settings(_prod_env(DB_SSL_REQUIRE="True"), ["DATABASES"])
    options = data["DATABASES"]["default"].get("OPTIONS", {})
    assert options.get("sslmode") == "require"


def test_db_conn_max_age_defaults_to_zero_and_enables_health_checks_when_positive() -> None:
    """DB_CONN_MAX_AGE defaults to 0; positive values enable CONN_HEALTH_CHECKS."""
    default_data = load_settings(_prod_env(), ["DATABASES"])
    assert default_data["DATABASES"]["default"]["CONN_MAX_AGE"] == 0
    assert default_data["DATABASES"]["default"]["CONN_HEALTH_CHECKS"] is False

    pooled_data = load_settings(_prod_env(DB_CONN_MAX_AGE="60"), ["DATABASES"])
    assert pooled_data["DATABASES"]["default"]["CONN_MAX_AGE"] == 60
    assert pooled_data["DATABASES"]["default"]["CONN_HEALTH_CHECKS"] is True


def test_render_external_hostname_appended_to_allowed_hosts_without_duplicates() -> None:
    """RENDER_EXTERNAL_HOSTNAME is appended to ALLOWED_HOSTS once without duplicating."""
    added = load_settings(
        _prod_env(
            ALLOWED_HOSTS="api.example.com",
            RENDER_EXTERNAL_HOSTNAME="tickets-api.onrender.com",
        ),
        ["ALLOWED_HOSTS"],
    )
    assert added["ALLOWED_HOSTS"] == ["api.example.com", "tickets-api.onrender.com"]

    deduped = load_settings(
        _prod_env(
            ALLOWED_HOSTS="tickets-api.onrender.com, api.example.com",
            RENDER_EXTERNAL_HOSTNAME="tickets-api.onrender.com",
        ),
        ["ALLOWED_HOSTS"],
    )
    assert deduped["ALLOWED_HOSTS"] == ["tickets-api.onrender.com", "api.example.com"]


def test_render_external_url_added_to_csrf_trusted_origins() -> None:
    """CSRF_TRUSTED_ORIGINS parses env list and appends RENDER_EXTERNAL_URL without dupes."""
    data = load_settings(
        _prod_env(
            CSRF_TRUSTED_ORIGINS="https://admin.example.com, , https://app.example.com ",
            RENDER_EXTERNAL_URL="https://tickets-api.onrender.com",
        ),
        ["CSRF_TRUSTED_ORIGINS"],
    )
    assert data["CSRF_TRUSTED_ORIGINS"] == [
        "https://admin.example.com",
        "https://app.example.com",
        "https://tickets-api.onrender.com",
    ]


def test_cors_origins_parsed_trimmed_and_empty_by_default_in_production() -> None:
    """CORS_ALLOWED_ORIGINS trims whitespace, drops empties, and defaults to []."""
    empty_data = load_settings(_prod_env(), ["CORS_ALLOWED_ORIGINS"])
    assert empty_data["CORS_ALLOWED_ORIGINS"] == []

    parsed = load_settings(
        _prod_env(CORS_ALLOWED_ORIGINS=" https://a.test/ , , https://b.test "),
        ["CORS_ALLOWED_ORIGINS"],
    )
    assert parsed["CORS_ALLOWED_ORIGINS"] == ["https://a.test", "https://b.test"]


def test_no_wildcard_cors_setting_exists() -> None:
    """Wildcard CORS_ALLOW_ALL_ORIGINS must remain disabled."""
    data = load_settings(
        _prod_env(CORS_ALLOWED_ORIGINS="https://a.test"),
        ["CORS_ALLOW_ALL_ORIGINS"],
    )
    assert data["CORS_ALLOW_ALL_ORIGINS"] in (None, False)


def test_security_settings_enabled_when_debug_false() -> None:
    """HTTPS proxy header, redirects, secure cookies, HSTS, and frame headers turn on."""
    data = load_settings(
        _prod_env(),
        [
            "SECURE_PROXY_SSL_HEADER",
            "SECURE_SSL_REDIRECT",
            "SESSION_COOKIE_SECURE",
            "CSRF_COOKIE_SECURE",
            "SECURE_HSTS_SECONDS",
            "SECURE_HSTS_INCLUDE_SUBDOMAINS",
            "SECURE_HSTS_PRELOAD",
            "SECURE_CONTENT_TYPE_NOSNIFF",
            "X_FRAME_OPTIONS",
        ],
    )
    assert data["SECURE_PROXY_SSL_HEADER"] == ["HTTP_X_FORWARDED_PROTO", "https"]
    assert data["SECURE_SSL_REDIRECT"] is True
    assert data["SESSION_COOKIE_SECURE"] is True
    assert data["CSRF_COOKIE_SECURE"] is True
    assert data["SECURE_HSTS_SECONDS"] == 3600
    assert data["SECURE_HSTS_INCLUDE_SUBDOMAINS"] is False
    assert data["SECURE_HSTS_PRELOAD"] is False
    assert data["SECURE_CONTENT_TYPE_NOSNIFF"] is True
    assert data["X_FRAME_OPTIONS"] == "DENY"


def test_security_settings_relaxed_when_debug_true() -> None:
    """Development mode disables SSL redirect, secure cookies, and HSTS."""
    data = load_settings(
        {"DEBUG": "True", "DATABASE_URL": DEFAULT_DB_URL},
        [
            "SECURE_SSL_REDIRECT",
            "SESSION_COOKIE_SECURE",
            "CSRF_COOKIE_SECURE",
            "SECURE_HSTS_SECONDS",
        ],
    )
    assert data["SECURE_SSL_REDIRECT"] is False
    assert data["SESSION_COOKIE_SECURE"] is False
    assert data["CSRF_COOKIE_SECURE"] is False
    assert data["SECURE_HSTS_SECONDS"] == 0


def test_secure_ssl_redirect_can_be_disabled_by_env() -> None:
    """SECURE_SSL_REDIRECT=False overrides the production default for local proofs."""
    data = load_settings(_prod_env(SECURE_SSL_REDIRECT="False"), ["SECURE_SSL_REDIRECT"])
    assert data["SECURE_SSL_REDIRECT"] is False


def test_hsts_seconds_from_env_with_default_3600() -> None:
    """SECURE_HSTS_SECONDS reads integer override from env with 3600 default."""
    default_data = load_settings(_prod_env(), ["SECURE_HSTS_SECONDS"])
    assert default_data["SECURE_HSTS_SECONDS"] == 3600

    override_data = load_settings(_prod_env(SECURE_HSTS_SECONDS="86400"), ["SECURE_HSTS_SECONDS"])
    assert override_data["SECURE_HSTS_SECONDS"] == 86400


def test_whitenoise_storage_and_middleware_position() -> None:
    """CompressedStaticFilesStorage and WhiteNoiseMiddleware directly after SecurityMiddleware."""
    data = load_settings(_prod_env(), ["STATIC_ROOT", "STORAGES", "MIDDLEWARE"])
    assert data["STATIC_ROOT"].endswith("staticfiles")
    assert (
        data["STORAGES"]["staticfiles"]["BACKEND"]
        == "whitenoise.storage.CompressedStaticFilesStorage"
    )
    mw = data["MIDDLEWARE"]
    sec_idx = mw.index("django.middleware.security.SecurityMiddleware")
    wn_idx = mw.index("whitenoise.middleware.WhiteNoiseMiddleware")
    assert wn_idx == sec_idx + 1


def test_jwt_lifetimes_come_from_env_with_defaults() -> None:
    """SIMPLE_JWT lifetimes read JWT_ACCESS_MINUTES and JWT_REFRESH_DAYS with defaults."""
    default_data = load_settings(_prod_env(), ["SIMPLE_JWT"])
    assert default_data["SIMPLE_JWT"]["ACCESS_TOKEN_LIFETIME"] == 60 * 60
    assert default_data["SIMPLE_JWT"]["REFRESH_TOKEN_LIFETIME"] == 7 * 86400

    custom_data = load_settings(
        _prod_env(JWT_ACCESS_MINUTES="15", JWT_REFRESH_DAYS="14"),
        ["SIMPLE_JWT"],
    )
    assert custom_data["SIMPLE_JWT"]["ACCESS_TOKEN_LIFETIME"] == 15 * 60
    assert custom_data["SIMPLE_JWT"]["REFRESH_TOKEN_LIFETIME"] == 14 * 86400


def test_check_deploy_reports_no_issues_with_production_env() -> None:
    """manage.py check --deploy exits 0 with zero warnings under production settings."""
    proc = run_manage(_prod_env(), "check", "--deploy")
    combined = proc.stdout + proc.stderr
    assert proc.returncode == 0, combined
    assert "no issues" in combined.lower(), combined
    assert "WARNINGS:" not in combined, combined


def test_migrate_plan_is_clean_in_production_mode() -> None:
    """makemigrations --check exits 0 cleanly when running in production mode."""
    proc = run_manage(_prod_env(), "makemigrations", "--check", "--dry-run")
    assert proc.returncode == 0, proc.stdout + proc.stderr

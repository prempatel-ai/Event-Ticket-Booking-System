"""Django settings for the Event Ticket Booking System."""

import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
import dotenv
from django.core.exceptions import ImproperlyConfigured

# --- Paths and environment loading ---
BASE_DIR = Path(__file__).resolve().parent.parent


def _env_bool(name: str, default: bool = False) -> bool:
    """Parse a boolean environment variable."""
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_list(name: str) -> list[str]:
    """Parse a comma-separated environment variable into trimmed non-empty strings."""
    raw = os.environ.get(name, "")
    return [item.strip() for item in raw.split(",") if item.strip()]


def _env_origins(name: str) -> list[str]:
    """Parse origin env vars and strip trailing slashes to avoid corsheaders.E014."""
    return [origin.rstrip("/") for origin in _env_list(name) if origin.rstrip("/")]


def _env_int(name: str, default: int) -> int:
    """Parse an integer environment variable with a fallback default."""
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    return int(raw.strip())


def _append_unique(items: list[str], candidate: str) -> list[str]:
    """Append trimmed candidate to items if non-empty and not already present."""
    cleaned = candidate.strip()
    if cleaned and cleaned not in items:
        items.append(cleaned)
    return items


if not _env_bool("DISABLE_DOTENV", False):
    dotenv.load_dotenv(BASE_DIR / ".env")


# --- Core security and host settings ---
DEBUG = _env_bool("DEBUG", False)

_secret_key = os.environ.get("SECRET_KEY", "").strip()
if DEBUG:
    if not _secret_key:
        _secret_key = "django-insecure-local-dev-only-key"
elif not _secret_key or len(_secret_key) < 32 or _secret_key.startswith("django-insecure"):
    raise ImproperlyConfigured(
        "SECRET_KEY must be at least 32 characters and not start with "
        "'django-insecure' when DEBUG is False."
    )
SECRET_KEY = _secret_key

ALLOWED_HOSTS = _append_unique(
    _env_list("ALLOWED_HOSTS"),
    os.environ.get("RENDER_EXTERNAL_HOSTNAME", ""),
)
CSRF_TRUSTED_ORIGINS = _append_unique(
    _env_origins("CSRF_TRUSTED_ORIGINS"),
    os.environ.get("RENDER_EXTERNAL_URL", "").rstrip("/"),
)
CORS_ALLOWED_ORIGINS = _env_origins("CORS_ALLOWED_ORIGINS")
CORS_ALLOW_ALL_ORIGINS = False

if DEBUG:
    SECURE_SSL_REDIRECT = False
    SESSION_COOKIE_SECURE = False
    CSRF_COOKIE_SECURE = False
    SECURE_HSTS_SECONDS = 0
else:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = _env_bool("SECURE_SSL_REDIRECT", True)
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = _env_int("SECURE_HSTS_SECONDS", 3600)
    SECURE_HSTS_INCLUDE_SUBDOMAINS = False
    SECURE_HSTS_PRELOAD = False
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = "DENY"
    # HSTS subdomains and preload stay disabled on shared *.onrender.com hosts.
    SILENCED_SYSTEM_CHECKS = ["security.W005", "security.W021"]


# --- Applications and middleware ---
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "apps.common",
    "apps.accounts",
    "apps.events",
    "apps.bookings",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
APPEND_SLASH = False

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# --- Database (PostgreSQL required; no SQLite fallback) ---
if not os.environ.get("DATABASE_URL", "").strip():
    raise ImproperlyConfigured("DATABASE_URL is required.")

_db_conn_max_age = _env_int("DB_CONN_MAX_AGE", 0)
DATABASES = {
    "default": dj_database_url.config(
        env="DATABASE_URL",
        ssl_require=_env_bool("DB_SSL_REQUIRE", False),
        conn_max_age=_db_conn_max_age,
        conn_health_checks=_db_conn_max_age > 0,
    )
}


# --- Authentication and password validation ---
AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# --- DRF and SimpleJWT ---
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PARSER_CLASSES": [
        "apps.common.parsers.StrictJSONParser",
    ],
    "EXCEPTION_HANDLER": "apps.common.error_handler.api_exception_handler",
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=_env_int("JWT_ACCESS_MINUTES", 60)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=_env_int("JWT_REFRESH_DAYS", 7)),
    "ROTATE_REFRESH_TOKENS": False,
}

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "").strip()


# --- Internationalization and static files ---
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# --- Logging ---
_log_level = (os.environ.get("LOG_LEVEL", "").strip() or "INFO").upper()
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {
            "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "stream": "ext://sys.stdout",
            "level": _log_level,
            "formatter": "standard",
            "filters": [],
        },
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": _log_level,
            "propagate": False,
        },
        "django.request": {
            "handlers": ["console"],
            "level": _log_level,
            "propagate": True,
        },
        "apps": {
            "handlers": ["console"],
            "level": _log_level,
            "propagate": True,
        },
    },
}

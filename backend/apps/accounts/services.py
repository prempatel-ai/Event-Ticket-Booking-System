"""Application services for user registration, authentication, and admin seeding."""

from django.contrib.auth import authenticate
from django.db import IntegrityError
from rest_framework.exceptions import ValidationError

from apps.accounts.models import User
from apps.common.exceptions import InvalidCredentials

DUPLICATE_EMAIL_MESSAGE = "A user with this email already exists."


def register_user(name: str, email: str, password: str) -> User:
    """Create a standard user account while handling concurrent email collisions."""
    normalized_email = email.strip().lower()
    normalized_name = name.strip()
    try:
        return User.objects.create_user(
            email=normalized_email,
            password=password,
            name=normalized_name,
        )
    except IntegrityError as exc:
        raise ValidationError({"email": [DUPLICATE_EMAIL_MESSAGE]}) from exc


def authenticate_credentials(email: str, password: str) -> User:
    """Verify email and password, raising InvalidCredentials on any failure."""
    normalized_email = email.strip().lower()
    user = authenticate(email=normalized_email, password=password)
    if user is None:
        raise InvalidCredentials()
    return user


def ensure_admin(email: str, password: str, name: str = "Admin") -> tuple[User, bool]:
    """Create or promote a staff superuser idempotently, returning (user, created)."""
    normalized_email = email.strip().lower()
    cleaned_name = name.strip()
    existing = User.objects.filter(email=normalized_email).first()

    if existing is None:
        admin = User.objects.create_superuser(
            email=normalized_email,
            password=password,
            name=cleaned_name or "Admin",
        )
        return admin, True

    existing.is_staff = True
    existing.is_superuser = True
    existing.is_active = True
    existing.set_password(password)
    if cleaned_name:
        existing.name = cleaned_name
    existing.save()
    return existing, False

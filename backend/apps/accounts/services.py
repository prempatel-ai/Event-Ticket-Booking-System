"""Application services for user registration, authentication, and admin seeding."""

from django.db import IntegrityError
from rest_framework.exceptions import ValidationError

from apps.accounts.models import User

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

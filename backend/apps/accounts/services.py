"""Application services for user registration, authentication, and admin seeding."""

from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from apps.accounts.google import GoogleTokenVerifier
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


def authenticate_google(verifier: GoogleTokenVerifier, id_token: str) -> tuple[User, bool]:
    """Verify a Google ID token and return or create the matching User."""
    identity = verifier.verify(id_token)
    email = identity.email.strip().lower()
    existing = User.objects.filter(email=email).first()
    if existing is not None:
        if not existing.is_active:
            raise InvalidCredentials()
        return existing, False

    display_name = (identity.name.strip() or email.split("@", 1)[0])[:150]
    try:
        with transaction.atomic():
            created_user = User.objects.create_user(
                email=email,
                password=None,
                name=display_name,
            )
            return created_user, True
    except IntegrityError as exc:
        existing = User.objects.filter(email=email).first()
        if existing is None:
            raise
        if not existing.is_active:
            raise InvalidCredentials() from exc
        return existing, False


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

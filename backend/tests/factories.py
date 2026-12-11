"""Test object factories for creating users and admins in PostgreSQL."""

from itertools import count

from django.contrib.auth import get_user_model

User = get_user_model()

_user_counter = count(1)


def make_user(
    email: str | None = None,
    password: str = "S3curePass!",
    name: str = "Test User",
    is_staff: bool = False,
):
    """Create and persist a user via User.objects.create_user."""
    resolved_email = email if email is not None else f"user{next(_user_counter)}@example.com"
    return User.objects.create_user(
        email=resolved_email,
        password=password,
        name=name,
        is_staff=is_staff,
    )


def make_admin(
    email: str | None = None,
    password: str = "S3curePass!",
    name: str = "Admin User",
):
    """Create and persist a staff user via make_user."""
    return make_user(
        email=email,
        password=password,
        name=name,
        is_staff=True,
    )

"""Tests for the custom email-based User model, manager, and DB constraints."""

import pytest
from django.contrib.auth import get_user_model
from django.core.exceptions import FieldDoesNotExist
from django.core.management import call_command
from django.db import IntegrityError, transaction

User = get_user_model()


@pytest.mark.django_db
def test_create_user_lowercases_and_strips_email() -> None:
    """create_user strips surrounding whitespace and lowercases email."""
    user = User.objects.create_user(
        email="  Alice.Smith@Example.COM ",
        password="S3curePass!",
        name="Alice Smith",
    )
    assert user.email == "alice.smith@example.com"
    assert user.name == "Alice Smith"


@pytest.mark.django_db
def test_create_user_requires_email() -> None:
    """create_user raises ValueError when email is blank or whitespace."""
    with pytest.raises(ValueError, match="Email is required"):
        User.objects.create_user(email="", password="S3curePass!", name="Ada")

    with pytest.raises(ValueError, match="Email is required"):
        User.objects.create_user(email="   ", password="S3curePass!", name="Ada")


@pytest.mark.django_db
def test_create_user_hashes_password() -> None:
    """create_user stores a hashed password rather than plaintext."""
    user = User.objects.create_user(
        email="ada@example.com",
        password="S3curePass!",
        name="Ada Lovelace",
    )
    assert user.password != "S3curePass!"
    assert user.check_password("S3curePass!") is True


@pytest.mark.django_db
def test_email_unique_case_insensitive_at_db_level() -> None:
    """Database constraint rejects emails differing only by case when bypassing manager."""
    User.objects.create(email="a@x.com", name="First", password="!")

    with pytest.raises(IntegrityError):
        with transaction.atomic():
            User.objects.create(email="A@x.com", name="Second", password="!")


@pytest.mark.django_db
def test_create_superuser_sets_staff_and_superuser() -> None:
    """create_superuser sets is_staff=True and is_superuser=True."""
    admin = User.objects.create_superuser(
        email="Admin@Example.com",
        password="S3curePass!",
        name="Admin User",
    )
    assert admin.email == "admin@example.com"
    assert admin.is_staff is True
    assert admin.is_superuser is True


@pytest.mark.django_db
def test_create_superuser_rejects_is_staff_false() -> None:
    """create_superuser raises ValueError when is_staff or is_superuser is False."""
    with pytest.raises(ValueError):
        User.objects.create_superuser(
            email="admin@example.com",
            password="S3curePass!",
            name="Admin",
            is_staff=False,
        )

    with pytest.raises(ValueError):
        User.objects.create_superuser(
            email="admin2@example.com",
            password="S3curePass!",
            name="Admin",
            is_superuser=False,
        )


def test_user_has_no_username_first_name_last_name_fields() -> None:
    """User removes AbstractUser username, first_name, and last_name fields."""
    for removed_field in ("username", "first_name", "last_name"):
        with pytest.raises(FieldDoesNotExist):
            User._meta.get_field(removed_field)


def test_username_field_is_email_and_required_fields_is_name() -> None:
    """User authenticates by email and requires name."""
    assert User.USERNAME_FIELD == "email"
    assert User.REQUIRED_FIELDS == ["name"]


@pytest.mark.django_db
def test_str_returns_email() -> None:
    """str(user) returns the normalized email address."""
    user = User.objects.create_user(
        email="Ada@Example.com",
        password="S3curePass!",
        name="Ada",
    )
    assert str(user) == "ada@example.com"


@pytest.mark.django_db
def test_new_user_is_not_staff_by_default() -> None:
    """Standard users created via create_user are neither staff nor superuser."""
    user = User.objects.create_user(
        email="regular@example.com",
        password="S3curePass!",
        name="Regular",
    )
    assert user.is_staff is False
    assert user.is_superuser is False


@pytest.mark.django_db
def test_check_framework_reports_no_errors_for_user_model() -> None:
    """Django system checks pass cleanly for the custom User model."""
    call_command("check")

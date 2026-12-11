"""Custom email-based user model and manager."""

from typing import Any

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.db.models.functions import Lower


class UserManager(BaseUserManager):
    """Manager for the email-authenticated custom User model."""

    use_in_migrations = True

    def _create_user(
        self,
        email: str,
        password: str | None,
        name: str = "",
        **extra_fields: Any,
    ) -> "User":
        """Normalize email, hash password, and persist a User row."""
        normalized_email = (email or "").strip().lower()
        if not normalized_email:
            raise ValueError("Email is required.")

        user = self.model(
            email=normalized_email,
            name=name.strip(),
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(
        self,
        email: str,
        password: str | None = None,
        name: str = "",
        **extra_fields: Any,
    ) -> "User":
        """Create and save a regular non-staff user."""
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, name=name, **extra_fields)

    def create_superuser(
        self,
        email: str,
        password: str | None = None,
        name: str = "",
        **extra_fields: Any,
    ) -> "User":
        """Create and save a staff superuser."""
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self._create_user(email, password, name=name, **extra_fields)


class User(AbstractUser):
    """Custom user authenticated by normalized email address instead of username."""

    username = None
    first_name = None
    last_name = None

    email = models.EmailField(max_length=254, unique=True)
    name = models.CharField(max_length=150)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    class Meta:
        """Model metadata and case-insensitive email uniqueness constraint."""

        constraints = [
            models.UniqueConstraint(
                Lower("email"),
                name="accounts_user_email_lower_uniq",
            )
        ]

    def __str__(self) -> str:
        """Return the user's email address."""
        return self.email

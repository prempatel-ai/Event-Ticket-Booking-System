"""Test object factories for creating users, admins, and events in PostgreSQL."""

from datetime import timedelta
from decimal import Decimal
from itertools import count
from typing import Any

from django.contrib.auth import get_user_model

from apps.common.clock import get_clock

User = get_user_model()

_user_counter = count(1)
_event_counter = count(1)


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


def make_event(**overrides: Any):
    """Create and persist an Event with sensible defaults relative to get_clock()."""
    from apps.events.constants import Category
    from apps.events.models import Event

    defaults: dict[str, Any] = {
        "code": f"EVT-{next(_event_counter):04d}",
        "name": "Test Event",
        "venue": "Test Venue",
        "category": Category.CONCERT,
        "starts_at": get_clock().now() + timedelta(days=7),
        "ticket_price": Decimal("25.00"),
        "seats_available": 100,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


def make_past_event(**overrides: Any):
    """Create and persist an Event whose starts_at is 1 day before get_clock().now()."""
    overrides.setdefault("starts_at", get_clock().now() - timedelta(days=1))
    return make_event(**overrides)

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
_booking_counter = count(1)

TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc```\x00\x00"
    b"\x00\x04\x00\x01\xf6\x178U\x00\x00\x00\x00IEND\xaeB`\x82"
)
TINY_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
TINY_WEBP = b"RIFF\x14\x00\x00\x00WEBP" + b"\x00" * 12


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
        "description": "",
        "venue": "Test Venue",
        "street_address": "",
        "city": "",
        "state": "",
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


def make_booking(
    user: Any = None,
    event: Any = None,
    tickets: int = 1,
    status: str = "confirmed",
    booked_at: Any = None,
    **overrides: Any,
):
    """Create and persist a Booking directly without modifying event.seats_available."""
    from apps.bookings.constants import Status
    from apps.bookings.models import Booking

    resolved_user = user if user is not None else make_user()
    resolved_event = event if event is not None else make_event()
    resolved_booked_at = booked_at if booked_at is not None else get_clock().now()
    unit_price = overrides.pop("unit_price", resolved_event.ticket_price)
    total_price = overrides.pop(
        "total_price", (Decimal(unit_price) * tickets).quantize(Decimal("0.01"))
    )
    default_cancelled_at = (
        resolved_booked_at + timedelta(hours=1) if status == Status.CANCELLED else None
    )
    cancelled_at = overrides.pop("cancelled_at", default_cancelled_at)
    reference = overrides.pop("reference", None)
    if reference is None:
        from apps.common.codes import CODE_ALPHABET

        n = next(_booking_counter)
        chars = []
        base = len(CODE_ALPHABET)
        for _ in range(6):
            chars.append(CODE_ALPHABET[n % base])
            n //= base
        reference = f"EVT-{''.join(reversed(chars))}"

    return Booking.objects.create(
        user=resolved_user,
        event=resolved_event,
        tickets=tickets,
        unit_price=unit_price,
        total_price=total_price,
        status=status,
        booked_at=resolved_booked_at,
        cancelled_at=cancelled_at,
        reference=reference,
        **overrides,
    )


def make_event_image(
    event: Any = None,
    data: bytes = TINY_PNG,
    content_type: str = "image/png",
    filename: str = "photo.png",
    is_cover: bool = False,
    sort_order: int = 0,
):
    """Create and persist an EventImage row for tests."""
    from apps.events.models import EventImage

    resolved_event = event if event is not None else make_event()
    return EventImage.objects.create(
        event=resolved_event,
        data=data,
        content_type=content_type,
        filename=filename,
        size_bytes=len(data),
        is_cover=is_cover,
        sort_order=sort_order,
    )


def make_performer(
    event: Any = None,
    name: str = "Rohan Joshi",
    role: str | None = None,
    short_description: str = "Headlining performer.",
    photo_bytes: bytes | None = None,
    sort_order: int = 0,
):
    """Create and persist an EventPerformer row for tests."""
    from apps.events.constants import PerformerRole
    from apps.events.models import EventPerformer
    from apps.events.rules import detect_image_content_type

    resolved_event = event if event is not None else make_event()
    resolved_role = role if role is not None else PerformerRole.HEADLINER
    photo_ct = ""
    photo_size = None
    if photo_bytes is not None:
        photo_ct = detect_image_content_type(photo_bytes) or "image/png"
        photo_size = len(photo_bytes)
    return EventPerformer.objects.create(
        event=resolved_event,
        name=name,
        role=resolved_role,
        short_description=short_description,
        photo_data=photo_bytes,
        photo_content_type=photo_ct,
        photo_size_bytes=photo_size,
        sort_order=sort_order,
    )

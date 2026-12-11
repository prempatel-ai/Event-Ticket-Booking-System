"""Read-only database selectors for querying bookings."""

from typing import Any

from django.db.models import QuerySet

from apps.bookings.models import Booking


def bookings_for_user(user: Any) -> QuerySet[Booking]:
    """Return bookings for `user` with preloaded event summaries, newest first."""
    return Booking.objects.filter(user=user).select_related("event").order_by("-booked_at", "-id")

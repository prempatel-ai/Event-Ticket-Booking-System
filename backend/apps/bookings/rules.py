"""Pure Python business rules for bookings."""

from datetime import datetime

from apps.events.rules import has_started


def can_cancel(status: str, event_starts_at: datetime, now: datetime) -> bool:
    """Return True only when booking is confirmed and its event has not started."""
    return status == "confirmed" and not has_started(event_starts_at, now)

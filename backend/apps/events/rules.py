"""Pure domain rules for events with zero framework dependencies."""

from datetime import datetime


def normalize_code(raw: str) -> str:
    """Trim surrounding whitespace and uppercase an event code."""
    return raw.strip().upper()


def has_started(starts_at: datetime, now: datetime) -> bool:
    """Return True when the event start instant has been reached or passed."""
    return starts_at <= now


def is_sold_out(seats_available: int) -> bool:
    """Return True when no seats remain available."""
    return seats_available <= 0

"""Injectable clock abstraction so time-dependent logic is deterministic in tests."""

from datetime import UTC, datetime, timedelta
from typing import Protocol


class Clock(Protocol):
    """Protocol for reading the current UTC instant."""

    def now(self) -> datetime:
        """Return the current timezone-aware UTC datetime."""
        ...


class SystemClock:
    """Production clock reading the real system UTC time."""

    def now(self) -> datetime:
        """Return the current timezone-aware UTC datetime."""
        return datetime.now(UTC)


def _require_aware(instant: datetime) -> datetime:
    """Validate that a datetime is timezone-aware."""
    if instant.tzinfo is None or instant.utcoffset() is None:
        raise ValueError("FixedClock requires a timezone-aware datetime.")
    return instant


class FixedClock:
    """Deterministic clock used in tests with explicit time control."""

    def __init__(self, instant: datetime) -> None:
        """Initialize the clock with a timezone-aware datetime."""
        self._instant = _require_aware(instant)

    def now(self) -> datetime:
        """Return the currently configured instant."""
        return self._instant

    def set(self, instant: datetime) -> None:
        """Set the clock to a new timezone-aware instant."""
        self._instant = _require_aware(instant)

    def advance(self, delta: timedelta) -> None:
        """Advance the current instant by the given timedelta."""
        self._instant = self._instant + delta


_active_clock: Clock = SystemClock()


def get_clock() -> Clock:
    """Return the active clock instance."""
    return _active_clock


def set_clock(clock: Clock) -> None:
    """Override the active clock (intended for tests)."""
    global _active_clock
    _active_clock = clock


def reset_clock() -> None:
    """Restore the active clock to SystemClock."""
    global _active_clock
    _active_clock = SystemClock()

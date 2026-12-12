"""Tests for the injectable clock protocol and implementations."""

from datetime import UTC, datetime, timedelta

import pytest

from apps.common.clock import (
    FixedClock,
    SystemClock,
    get_clock,
    reset_clock,
    set_clock,
)


def test_system_clock_now_is_timezone_aware_utc() -> None:
    """SystemClock.now() returns a timezone-aware datetime in UTC."""
    now = SystemClock().now()
    assert now.tzinfo is not None
    assert now.utcoffset() == timedelta(0)


def test_fixed_clock_returns_set_time() -> None:
    """FixedClock returns the configured instant and updates via set()."""
    initial = datetime(2027, 3, 1, 18, 30, tzinfo=UTC)
    later = datetime(2027, 3, 2, 9, 0, tzinfo=UTC)
    clock = FixedClock(initial)

    assert clock.now() == initial
    clock.set(later)
    assert clock.now() == later


def test_fixed_clock_advance_moves_time() -> None:
    """FixedClock.advance() moves the current instant forward by delta."""
    start = datetime(2027, 3, 1, 18, 0, tzinfo=UTC)
    clock = FixedClock(start)

    clock.advance(timedelta(minutes=30))

    assert clock.now() == datetime(2027, 3, 1, 18, 30, tzinfo=UTC)


def test_fixed_clock_rejects_naive_datetime() -> None:
    """FixedClock rejects naive datetimes in constructor and set()."""
    naive = datetime(2027, 3, 1, 18, 0)
    with pytest.raises(ValueError):
        FixedClock(naive)

    clock = FixedClock(datetime(2027, 3, 1, 18, 0, tzinfo=UTC))
    with pytest.raises(ValueError):
        clock.set(naive)


def test_set_clock_changes_get_clock() -> None:
    """set_clock() replaces the active clock returned by get_clock()."""
    fixed = FixedClock(datetime(2027, 4, 1, 10, 0, tzinfo=UTC))
    try:
        set_clock(fixed)
        assert get_clock() is fixed
    finally:
        reset_clock()


def test_reset_clock_restores_system_clock() -> None:
    """reset_clock() restores the active clock to a SystemClock."""
    set_clock(FixedClock(datetime(2027, 4, 1, 10, 0, tzinfo=UTC)))
    reset_clock()
    assert isinstance(get_clock(), SystemClock)


def test_fixed_clock_fixture_sets_default_time(fixed_clock) -> None:
    """fixed_clock fixture installs 2027-01-15T12:00:00Z as the active clock."""
    assert get_clock() is fixed_clock
    assert get_clock().now() == datetime(2027, 1, 15, 12, 0, tzinfo=UTC)


def test_fixed_clock_fixture_resets_after_test() -> None:
    """Active clock is restored to SystemClock after a fixed_clock test finishes."""
    assert isinstance(get_clock(), SystemClock)

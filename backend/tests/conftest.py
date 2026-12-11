"""Shared pytest fixtures for the backend test suite."""

from datetime import UTC, datetime

import pytest


@pytest.fixture
def fixed_clock():
    """Install a deterministic FixedClock for a test and restore SystemClock afterwards."""
    from apps.common.clock import FixedClock, reset_clock, set_clock

    clock = FixedClock(datetime(2027, 1, 15, 12, 0, tzinfo=UTC))
    set_clock(clock)
    try:
        yield clock
    finally:
        reset_clock()

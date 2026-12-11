"""Shared pytest fixtures for the backend test suite."""

from datetime import UTC, datetime

import pytest
from rest_framework.test import APIClient


@pytest.fixture
def api_client() -> APIClient:
    """Return a DRF APIClient instance."""
    return APIClient()


@pytest.fixture
def api_client_no_raise() -> APIClient:
    """Return a DRF APIClient that returns 500 responses instead of re-raising."""
    return APIClient(raise_request_exception=False)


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

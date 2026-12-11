"""Shared pytest fixtures for the backend test suite."""

from datetime import UTC, datetime

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from tests.factories import make_admin, make_booking, make_event, make_user


@pytest.fixture
def api_client() -> APIClient:
    """Return a DRF APIClient instance."""
    return APIClient()


@pytest.fixture
def api_client_no_raise() -> APIClient:
    """Return a DRF APIClient that returns 500 responses instead of re-raising."""
    return APIClient(raise_request_exception=False)


@pytest.fixture
def user(db):
    """Create and return a standard user."""
    return make_user()


@pytest.fixture
def admin_user(db):
    """Create and return a staff user."""
    return make_admin()


@pytest.fixture
def auth_client(user) -> APIClient:
    """Return an APIClient authenticated as a normal user via Bearer token."""
    client = APIClient()
    token = str(AccessToken.for_user(user))
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def admin_client(admin_user) -> APIClient:
    """Return an APIClient authenticated as a staff user via Bearer token."""
    client = APIClient()
    token = str(AccessToken.for_user(admin_user))
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def event(db):
    """Create and return a future Event instance."""
    return make_event()


@pytest.fixture
def booking(db):
    """Create and return a confirmed Booking instance."""
    return make_booking()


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

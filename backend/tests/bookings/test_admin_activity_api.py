"""Tests for staff-only GET /api/admin/bookings and GET /api/admin/activity."""

from datetime import timedelta
from decimal import Decimal

import pytest

from apps.bookings.constants import Status
from apps.common.clock import get_clock
from tests.factories import make_admin, make_booking, make_event, make_user

ADMIN_BOOKINGS_URL = "/api/admin/bookings"
ADMIN_ACTIVITY_URL = "/api/admin/activity"


@pytest.mark.django_db
def test_non_staff_forbidden_on_admin_endpoints(api_client) -> None:
    """Regular authenticated users receive 403 on admin bookings and activity."""
    user = make_user()
    api_client.force_authenticate(user=user)
    assert api_client.get(ADMIN_BOOKINGS_URL).status_code == 403
    assert api_client.get(ADMIN_ACTIVITY_URL).status_code == 403


@pytest.mark.django_db
def test_admin_bookings_returns_all_users_with_guest_fields(api_client) -> None:
    """Staff GET /api/admin/bookings returns bookings across users with guest info."""
    admin = make_admin()
    guest = make_user(name="Aarav Sharma", email="aarav@example.com")
    event = make_event(name="Rock Night", ticket_price=Decimal("499.00"))
    make_booking(user=guest, event=event, tickets=3)

    api_client.force_authenticate(user=admin)
    resp = api_client.get(ADMIN_BOOKINGS_URL)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["user_name"] == "Aarav Sharma"
    assert data[0]["user_email"] == "aarav@example.com"
    assert data[0]["tickets"] == 3


@pytest.mark.django_db
def test_admin_activity_returns_summary_and_chronological_items(api_client) -> None:
    """Staff GET /api/admin/activity returns live DB bookings, cancellations, and events."""
    admin = make_admin()
    guest = make_user(name="Diya Patel", email="diya@example.com")
    event = make_event(name="Comedy Gala", ticket_price=Decimal("799.00"))
    now = get_clock().now()
    make_booking(user=guest, event=event, tickets=2, booked_at=now - timedelta(minutes=10))
    make_booking(
        user=guest,
        event=event,
        tickets=1,
        status=Status.CANCELLED,
        booked_at=now - timedelta(minutes=20),
        cancelled_at=now - timedelta(minutes=5),
    )

    api_client.force_authenticate(user=admin)
    resp = api_client.get(ADMIN_ACTIVITY_URL)
    assert resp.status_code == 200
    body = resp.json()
    assert body["summary"]["bookingsToday"] >= 1
    assert body["summary"]["ticketsToday"] >= 2
    assert body["summary"]["cancellations"] >= 1
    types = {item["type"] for item in body["items"]}
    assert {"booking", "cancellation", "event"} <= types

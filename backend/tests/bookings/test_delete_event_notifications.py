"""Tests for deleting an event with bookings and notifying only booked users."""

import pytest

from apps.bookings.models import Booking, UserNotification
from tests.factories import make_admin, make_booking, make_event, make_user


@pytest.mark.django_db
def test_delete_event_with_bookings_notifies_only_booked_users(api_client) -> None:
    """Deleting an event with bookings removes bookings and notifies only its booked users."""
    admin = make_admin()
    booked_user = make_user(name="Aarav", email="aarav@example.com")
    other_user = make_user(name="Diya", email="diya@example.com")
    target_event = make_event(name="Monsoon Matinee")
    other_event = make_event(name="Other Show")

    make_booking(user=booked_user, event=target_event, tickets=2)
    make_booking(user=other_user, event=other_event, tickets=1)

    api_client.force_authenticate(user=admin)
    resp = api_client.delete(f"/api/events/{target_event.pk}")
    assert resp.status_code == 204

    assert Booking.objects.filter(event_id=target_event.pk).count() == 0
    assert UserNotification.objects.filter(user=booked_user).count() == 1
    assert UserNotification.objects.filter(user=other_user).count() == 0

    notif = UserNotification.objects.get(user=booked_user)
    assert "Monsoon Matinee" in notif.title
    assert notif.is_read is False

    api_client.force_authenticate(user=booked_user)
    list_resp = api_client.get("/api/notifications/me")
    assert list_resp.status_code == 200
    assert list_resp.json()["unreadCount"] == 1

    read_resp = api_client.post("/api/notifications/me/read", {}, format="json")
    assert read_resp.status_code == 200
    assert api_client.get("/api/notifications/me").json()["unreadCount"] == 0

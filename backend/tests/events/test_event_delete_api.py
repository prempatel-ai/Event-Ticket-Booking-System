"""Tests for DELETE /api/events/{id}."""

import pytest

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.exceptions import EventHasBookings
from apps.events.models import Event
from tests.factories import make_booking, make_event


def _detail_url(event_id: int | str) -> str:
    """Return the /api/events/{id} URL for the given identifier."""
    return f"/api/events/{event_id}"


@pytest.mark.django_db
def test_anonymous_401(api_client) -> None:
    """Unauthenticated DELETE returns 401 not_authenticated."""
    event = make_event()
    response = api_client.delete(_detail_url(event.id))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_regular_user_403(auth_client) -> None:
    """Non-staff user receives 403 permission_denied."""
    event = make_event()
    response = auth_client.delete(_detail_url(event.id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"
    assert Event.objects.filter(pk=event.id).exists()


@pytest.mark.django_db
def test_regular_user_unknown_id_gets_403(auth_client) -> None:
    """Non-staff users receive 403 on unknown ids instead of 404."""
    response = auth_client.delete(_detail_url(999_999))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_admin_204_with_empty_body(admin_client) -> None:
    """Authenticated staff admin deletes event with 204 and empty body."""
    event = make_event()
    response = admin_client.delete(_detail_url(event.id))
    assert response.status_code == 204
    assert response.content == b""


@pytest.mark.django_db
def test_event_no_longer_listed_or_in_db(admin_client) -> None:
    """Deleted event disappears from DB and from GET /api/events."""
    event = make_event(code="GONE-1")
    response = admin_client.delete(_detail_url(event.id))
    assert response.status_code == 204
    assert not Event.objects.filter(pk=event.id).exists()
    list_res = admin_client.get("/api/events")
    assert all(item["id"] != event.id for item in list_res.json())


@pytest.mark.django_db
def test_second_delete_returns_404_envelope(admin_client) -> None:
    """Deleting the same event a second time returns 404 not_found envelope."""
    event = make_event()
    assert admin_client.delete(_detail_url(event.id)).status_code == 204
    second = admin_client.delete(_detail_url(event.id))
    assert second.status_code == 404
    assert second.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_unknown_id_404_envelope(admin_client) -> None:
    """Deleting an unknown id returns 404 not_found envelope."""
    response = admin_client.delete(_detail_url(999_999))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_returns_404_not_500(admin_client) -> None:
    """Ids exceeding 64-bit PostgreSQL integer range return 404 cleanly."""
    huge_id = 99_999_999_999_999_999_999_999
    response = admin_client.delete(_detail_url(huge_id))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_other_events_unaffected(admin_client) -> None:
    """Deleting one event leaves all other event rows intact."""
    victim = make_event(code="DEL-ME")
    survivor = make_event(code="KEEP-ME")
    assert admin_client.delete(_detail_url(victim.id)).status_code == 204
    assert Event.objects.filter(pk=survivor.id).exists()


@pytest.mark.django_db
def test_delete_event_with_confirmed_booking_returns_409_event_has_bookings(admin_client) -> None:
    """Admin DELETE on event with a confirmed booking returns 409 event_has_bookings."""
    booking = make_booking(status=Status.CONFIRMED)
    response = admin_client.delete(_detail_url(booking.event_id))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_has_bookings"


@pytest.mark.django_db
def test_delete_event_with_only_cancelled_booking_returns_409(admin_client) -> None:
    """Admin DELETE on event with only cancelled bookings also returns 409."""
    booking = make_booking(status=Status.CANCELLED)
    response = admin_client.delete(_detail_url(booking.event_id))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_has_bookings"


@pytest.mark.django_db
def test_event_still_exists_and_listed_after_blocked_delete(admin_client) -> None:
    """Blocked DELETE preserves the event in DB and GET /api/events."""
    booking = make_booking()
    assert admin_client.delete(_detail_url(booking.event_id)).status_code == 409
    assert Event.objects.filter(pk=booking.event_id).exists()
    events = admin_client.get("/api/events").json()
    assert any(item["id"] == booking.event_id for item in events)


@pytest.mark.django_db
def test_booking_rows_still_exist_after_blocked_delete(admin_client) -> None:
    """Blocked DELETE leaves referencing Booking rows untouched."""
    booking = make_booking()
    assert admin_client.delete(_detail_url(booking.event_id)).status_code == 409
    assert Booking.objects.filter(pk=booking.pk).exists()


@pytest.mark.django_db
def test_blocked_delete_response_uses_error_envelope_with_default_message(admin_client) -> None:
    """Blocked DELETE uses the JSON error envelope with EventHasBookings.default_message."""
    booking = make_booking()
    response = admin_client.delete(_detail_url(booking.event_id))
    assert response.status_code == 409
    assert response.json() == {
        "error": {
            "code": "event_has_bookings",
            "message": EventHasBookings.default_message,
        }
    }


@pytest.mark.django_db
def test_regular_user_gets_403_before_conflict(auth_client) -> None:
    """Non-staff users receive 403 permission_denied even if event has bookings."""
    booking = make_booking()
    response = auth_client.delete(_detail_url(booking.event_id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"

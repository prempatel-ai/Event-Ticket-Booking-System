"""Tests for POST /api/bookings/{id}/cancel."""

from datetime import timedelta

import pytest

from apps.bookings.constants import Status
from tests.factories import make_booking, make_event, make_past_event, make_user


def _cancel_url(booking_id: int | str) -> str:
    """Return POST /api/bookings/{id}/cancel URL."""
    return f"/api/bookings/{booking_id}/cancel"


@pytest.mark.django_db
def test_anonymous_gets_401_not_authenticated(api_client) -> None:
    """Unauthenticated POST to cancel returns 401 not_authenticated."""
    booking = make_booking()
    response = api_client.post(_cancel_url(booking.id))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client) -> None:
    """Invalid Bearer token on cancel returns 401 invalid_token."""
    booking = make_booking()
    api_client.credentials(HTTP_AUTHORIZATION="Bearer bad.jwt.token")
    response = api_client.post(_cancel_url(booking.id))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_owner_gets_200_with_cancelled_booking_object(auth_client, user, fixed_clock) -> None:
    """Booking owner receives 200 and full Booking JSON with status=cancelled."""
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=2)
    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 200
    data = response.json()
    assert list(data.keys()) == [
        "id",
        "reference",
        "event",
        "tickets",
        "unit_price",
        "total_price",
        "status",
        "booked_at",
        "cancelled_at",
        "can_cancel",
    ]
    assert data["id"] == booking.id
    assert data["tickets"] == 2
    assert data["status"] == Status.CANCELLED
    assert data["cancelled_at"] == "2027-01-15T12:00:00Z"
    assert data["can_cancel"] is False


@pytest.mark.django_db
def test_seats_restored_visible_in_public_event_list(
    api_client, auth_client, user, fixed_clock
) -> None:
    """Seats restored by cancellation are immediately visible in public GET /api/events."""
    event = make_event(seats_available=7)
    booking = make_booking(user=user, event=event, tickets=3)
    assert auth_client.post(_cancel_url(booking.id)).status_code == 200

    events = api_client.get("/api/events").json()
    matched = next(item for item in events if item["id"] == event.id)
    assert matched["seats_available"] == 10


@pytest.mark.django_db
def test_admin_can_cancel_own_booking(admin_client, admin_user, fixed_clock) -> None:
    """Staff admins can cancel bookings they own."""
    event = make_event(seats_available=5)
    booking = make_booking(user=admin_user, event=event, tickets=2)
    response = admin_client.post(_cancel_url(booking.id))
    assert response.status_code == 200
    assert response.json()["status"] == Status.CANCELLED


@pytest.mark.django_db
def test_cancel_then_book_again_works_and_seats_stay_consistent(
    auth_client, user, fixed_clock
) -> None:
    """Cancelling frees capacity so booking again keeps seats consistent."""
    event = make_event(seats_available=2)
    first_book = auth_client.post(f"/api/events/{event.id}/book", {"tickets": 2}, format="json")
    assert first_book.status_code == 201
    event.refresh_from_db()
    assert event.seats_available == 0

    assert auth_client.post(_cancel_url(first_book.json()["id"])).status_code == 200
    event.refresh_from_db()
    assert event.seats_available == 2

    second_book = auth_client.post(f"/api/events/{event.id}/book", {"tickets": 2}, format="json")
    assert second_book.status_code == 201
    event.refresh_from_db()
    assert event.seats_available == 0


@pytest.mark.django_db
def test_other_users_booking_returns_403_permission_denied_and_changes_nothing(
    auth_client, fixed_clock
) -> None:
    """Non-owners receive 403 permission_denied and booking/seats stay unchanged."""
    owner = make_user()
    event = make_event(seats_available=10)
    booking = make_booking(user=owner, event=event, tickets=3)
    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"
    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert event.seats_available == 10


@pytest.mark.django_db
def test_admin_cancelling_other_users_booking_returns_403(admin_client, fixed_clock) -> None:
    """Admins get 403 when trying to cancel another user's booking."""
    owner = make_user()
    booking = make_booking(user=owner)
    response = admin_client.post(_cancel_url(booking.id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_cancel_twice_returns_409_already_cancelled_and_seats_not_restored_twice(
    auth_client, user, fixed_clock
) -> None:
    """Second cancel returns 409 already_cancelled without restoring seats again."""
    event = make_event(seats_available=5)
    booking = make_booking(user=user, event=event, tickets=3)
    assert auth_client.post(_cancel_url(booking.id)).status_code == 200
    second = auth_client.post(_cancel_url(booking.id))
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "already_cancelled"
    event.refresh_from_db()
    assert event.seats_available == 8


@pytest.mark.django_db
def test_started_event_returns_409_event_started_and_changes_nothing(
    auth_client, user, fixed_clock
) -> None:
    """Advancing FixedClock past starts_at blocks cancel with 409 event_started."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(hours=1), seats_available=5)
    booking = make_booking(user=user, event=event, tickets=2)
    fixed_clock.advance(timedelta(hours=2))

    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_started"
    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Status.CONFIRMED
    assert event.seats_available == 5


@pytest.mark.django_db
def test_event_starting_exactly_now_returns_409(auth_client, user, fixed_clock) -> None:
    """Exact start instant (starts_at == now) blocks cancellation with 409."""
    event = make_event(starts_at=fixed_clock.now(), seats_available=5)
    booking = make_booking(user=user, event=event)
    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_started"


@pytest.mark.django_db
def test_other_users_cancelled_booking_returns_403_not_409(auth_client, fixed_clock) -> None:
    """Ownership (403) takes precedence over already-cancelled (409)."""
    owner = make_user()
    booking = make_booking(user=owner, status=Status.CANCELLED)
    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_own_cancelled_started_booking_returns_409_already_cancelled(
    auth_client, user, fixed_clock
) -> None:
    """already_cancelled (409) takes precedence over event_started (409)."""
    event = make_past_event()
    booking = make_booking(user=user, event=event, status=Status.CANCELLED)
    response = auth_client.post(_cancel_url(booking.id))
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "already_cancelled"


@pytest.mark.django_db
def test_unknown_booking_returns_404_envelope(auth_client) -> None:
    """Unknown booking id returns 404 not_found envelope."""
    response = auth_client.post(_cancel_url(999_999))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_returns_404_not_500(auth_client) -> None:
    """Oversized booking id returns 404 cleanly instead of DB overflow 500."""
    huge_id = 99_999_999_999_999_999_999_999
    response = auth_client.post(_cancel_url(huge_id))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_non_integer_id_returns_404_envelope(auth_client) -> None:
    """Non-integer booking id hits the catch-all 404 envelope."""
    response = auth_client.post(_cancel_url("abc"))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_body_is_ignored(auth_client, user, fixed_clock) -> None:
    """Cancel ignores arbitrary fields in request body."""
    booking = make_booking(user=user)
    response = auth_client.post(
        _cancel_url(booking.id),
        {"status": "confirmed", "tickets": 99},
        format="json",
    )
    assert response.status_code == 200
    assert response.json()["status"] == Status.CANCELLED
    assert response.json()["tickets"] == 1


@pytest.mark.django_db
def test_malformed_json_body_does_not_break_cancel(auth_client, user, fixed_clock) -> None:
    """Malformed JSON body is ignored cleanly on cancel."""
    booking = make_booking(user=user)
    response = auth_client.post(
        _cancel_url(booking.id),
        data="{not-json",
        content_type="application/json",
    )
    assert response.status_code == 200
    assert response.json()["status"] == Status.CANCELLED


@pytest.mark.django_db
def test_get_returns_405_envelope(auth_client) -> None:
    """GET /api/bookings/{id}/cancel returns 405 method_not_allowed envelope."""
    booking = make_booking()
    response = auth_client.get(_cancel_url(booking.id))
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


@pytest.mark.django_db
def test_trailing_slash_returns_404_envelope(auth_client) -> None:
    """Trailing slash on cancel route hits catch-all 404 JSON envelope."""
    booking = make_booking()
    response = auth_client.post(f"{_cancel_url(booking.id)}/")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_error_responses_use_error_envelope(auth_client) -> None:
    """Cancel error responses conform to {error: {code, message}}."""
    response = auth_client.post(_cancel_url(999_999))
    body = response.json()
    assert set(body.keys()) == {"error"}
    assert set(body["error"].keys()) == {"code", "message"}


@pytest.mark.django_db
def test_book_then_cancel_cycle_three_times_keeps_seats_equal_to_initial(
    auth_client, fixed_clock
) -> None:
    """Repeated API book-then-cancel cycles preserve original seats_available."""
    event = make_event(seats_available=10)
    for _ in range(3):
        booked = auth_client.post(f"/api/events/{event.id}/book", {"tickets": 4}, format="json")
        assert booked.status_code == 201
        cancelled = auth_client.post(_cancel_url(booked.json()["id"]))
        assert cancelled.status_code == 200
        assert cancelled.json()["status"] == Status.CANCELLED

    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_cancelled_booking_appears_cancelled_in_my_bookings(auth_client, user, fixed_clock) -> None:
    """After cancelling, GET /api/bookings/me lists the booking as cancelled."""
    event = make_event(seats_available=10)
    booking = make_booking(user=user, event=event, tickets=2)
    assert auth_client.post(_cancel_url(booking.id)).status_code == 200

    items = auth_client.get("/api/bookings/me").json()
    matched = next(item for item in items if item["id"] == booking.id)
    assert matched["status"] == Status.CANCELLED
    assert matched["cancelled_at"] == "2027-01-15T12:00:00Z"
    assert matched["can_cancel"] is False

"""Tests for POST /api/events/{id}/book."""

import json
from datetime import timedelta
from decimal import Decimal

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.validators import INT32_MAX
from apps.events.constants import Category
from tests.factories import make_event, make_past_event, make_user


def _book_url(event_id: int | str) -> str:
    """Return POST /api/events/{id}/book URL."""
    return f"/api/events/{event_id}/book"


@pytest.mark.django_db
def test_anonymous_gets_401_not_authenticated(api_client) -> None:
    """Unauthenticated POST to book endpoint returns 401 not_authenticated."""
    event = make_event()
    response = api_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client) -> None:
    """Invalid Bearer token returns 401 invalid_token."""
    event = make_event()
    api_client.credentials(HTTP_AUTHORIZATION="Bearer bad.jwt.token")
    response = api_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_regular_user_gets_201(auth_client, fixed_clock) -> None:
    """Authenticated normal user can book an open event and gets 201."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 201


@pytest.mark.django_db
def test_admin_gets_201(admin_client, fixed_clock) -> None:
    """Authenticated staff admin can also book tickets."""
    event = make_event(seats_available=10)
    response = admin_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 201


@pytest.mark.django_db
def test_response_shape_matches_api_md_booking_object(auth_client, fixed_clock) -> None:
    """201 response matches docs/api.md section 5 Booking schema."""
    event = make_event(
        ticket_price=Decimal("49.99"),
        seats_available=10,
        description="Should not appear in booking summary.",
        street_address="12 MG Road",
        city="Pune",
        state="Maharashtra",
    )
    response = auth_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 201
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
    assert list(data["event"].keys()) == ["id", "code", "name", "venue", "starts_at"]
    assert data["unit_price"] == "49.99"
    assert data["total_price"] == "99.98"
    assert data["status"] == Status.CONFIRMED
    assert data["cancelled_at"] is None
    assert data["can_cancel"] is True


@pytest.mark.django_db
def test_booking_persisted_for_token_user_not_payload_user(auth_client, user, fixed_clock) -> None:
    """Booking owner comes strictly from the JWT token, ignoring payload user."""
    other = make_user()
    event = make_event(seats_available=10)
    response = auth_client.post(
        _book_url(event.id),
        {"tickets": 2, "user": other.id},
        format="json",
    )
    assert response.status_code == 201
    booking = Booking.objects.get(pk=response.json()["id"])
    assert booking.user_id == user.id


@pytest.mark.django_db
def test_booked_at_equals_fixed_clock_instant(auth_client, fixed_clock) -> None:
    """Response booked_at matches fixed_clock.now()."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), {"tickets": 1}, format="json")
    assert response.status_code == 201
    assert response.json()["booked_at"] == "2027-01-15T12:00:00Z"


@pytest.mark.django_db
def test_seats_decrease_is_visible_in_event_list(auth_client, fixed_clock) -> None:
    """Remaining seats decrement is immediately reflected in GET /api/events."""
    event = make_event(seats_available=10)
    assert auth_client.post(_book_url(event.id), {"tickets": 4}, format="json").status_code == 201
    events = auth_client.get("/api/events").json()
    matched = next(item for item in events if item["id"] == event.id)
    assert matched["seats_available"] == 6
    assert matched["is_sold_out"] is False


@pytest.mark.django_db
def test_two_users_sequentially_exhaust_seats(fixed_clock) -> None:
    """Two users booking sequentially enforce remaining capacity and flip sold-out."""
    event = make_event(seats_available=5)
    user_a = make_user()
    user_b = make_user()
    client_a = APIClient()
    client_a.credentials(HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(user_a)}")
    client_b = APIClient()
    client_b.credentials(HTTP_AUTHORIZATION=f"Bearer {AccessToken.for_user(user_b)}")

    assert client_a.post(_book_url(event.id), {"tickets": 3}, format="json").status_code == 201
    over = client_b.post(_book_url(event.id), {"tickets": 3}, format="json")
    assert over.status_code == 409
    assert over.json()["error"]["code"] == "not_enough_seats"

    assert client_b.post(_book_url(event.id), {"tickets": 2}, format="json").status_code == 201
    events = client_a.get("/api/events").json()
    matched = next(item for item in events if item["id"] == event.id)
    assert matched["seats_available"] == 0
    assert matched["is_sold_out"] is True


@pytest.mark.django_db
def test_booking_exact_remaining_seats_returns_201(auth_client, fixed_clock) -> None:
    """Booking the exact last seats returns 201 and leaves seats_available at 0."""
    event = make_event(seats_available=3)
    response = auth_client.post(_book_url(event.id), {"tickets": 3}, format="json")
    assert response.status_code == 201
    event.refresh_from_db()
    assert event.seats_available == 0


@pytest.mark.django_db
@pytest.mark.parametrize(
    "bad_tickets",
    [0, -1, 1.5, 2.0, "2", "abc", "", True, False, None, [], {}, [2], INT32_MAX + 1],
)
def test_invalid_tickets_table(auth_client, fixed_clock, bad_tickets) -> None:
    """Every non-strict-integer or out-of-range ticket value returns 400 fields.tickets."""
    event = make_event(seats_available=10)
    response = auth_client.post(
        _book_url(event.id),
        data=json.dumps({"tickets": bad_tickets}),
        content_type="application/json",
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert "tickets" in body["error"]["fields"]
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.count() == 0


@pytest.mark.django_db
def test_missing_tickets_returns_400(auth_client) -> None:
    """Empty JSON object without tickets returns 400 fields.tickets."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), {}, format="json")
    assert response.status_code == 400
    assert "tickets" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_non_object_json_body_returns_400(auth_client) -> None:
    """JSON array payload returns 400 validation_error envelope."""
    event = make_event(seats_available=10)
    response = auth_client.post(
        _book_url(event.id), data=json.dumps([1]), content_type="application/json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_malformed_json_returns_400_envelope(auth_client) -> None:
    """Malformed JSON body returns 400 validation_error envelope."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), data="{bad", content_type="application/json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_wrong_content_type_returns_400_envelope(auth_client) -> None:
    """Non-JSON Content-Type returns 400 validation_error envelope."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), data="tickets=2", content_type="text/plain")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_empty_body_returns_400(auth_client) -> None:
    """Empty POST body returns 400 validation_error envelope."""
    event = make_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), data="", content_type="application/json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_invalid_body_on_unknown_event_returns_400_not_404(auth_client) -> None:
    """Body validation runs before existence check on POST /api/events/{id}/book."""
    response = auth_client.post(_book_url(999_999), {"tickets": 0}, format="json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_unknown_event_returns_404_envelope(auth_client) -> None:
    """Booking a nonexistent event with valid tickets returns 404 not_found."""
    response = auth_client.post(_book_url(999_999), {"tickets": 1}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_returns_404_not_500(auth_client) -> None:
    """Ids exceeding 64-bit integer range return 404 cleanly instead of 500."""
    huge_id = 99_999_999_999_999_999_999_999
    response = auth_client.post(_book_url(huge_id), {"tickets": 1}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_non_integer_id_returns_404_envelope(auth_client) -> None:
    """Non-integer event id segment hits catch-all 404 envelope."""
    response = auth_client.post(_book_url("abc"), {"tickets": 1}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_started_event_returns_409_event_started_and_changes_nothing(
    auth_client, fixed_clock
) -> None:
    """Booking a started event returns 409 event_started with no DB side effects."""
    event = make_past_event(seats_available=10)
    response = auth_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_started"
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.count() == 0


@pytest.mark.django_db
def test_event_starting_exactly_now_returns_409_event_started(auth_client, fixed_clock) -> None:
    """An event starting at clock.now() returns 409 event_started."""
    event = make_event(starts_at=fixed_clock.now(), seats_available=10)
    response = auth_client.post(_book_url(event.id), {"tickets": 1}, format="json")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_started"


@pytest.mark.django_db
def test_not_enough_seats_returns_409_with_remaining_in_message_and_changes_nothing(
    auth_client, fixed_clock
) -> None:
    """Requesting more tickets than available returns 409 with remaining count in message."""
    event = make_event(seats_available=2)
    response = auth_client.post(_book_url(event.id), {"tickets": 5}, format="json")
    assert response.status_code == 409
    error = response.json()["error"]
    assert error["code"] == "not_enough_seats"
    assert "2" in error["message"]
    event.refresh_from_db()
    assert event.seats_available == 2
    assert Booking.objects.count() == 0


@pytest.mark.django_db
def test_sold_out_returns_409_not_enough_seats(auth_client, fixed_clock) -> None:
    """Booking a sold-out future event returns 409 not_enough_seats."""
    event = make_event(seats_available=0)
    response = auth_client.post(_book_url(event.id), {"tickets": 1}, format="json")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "not_enough_seats"


@pytest.mark.django_db
def test_started_beats_not_enough_seats_in_precedence(auth_client, fixed_clock) -> None:
    """A started AND sold-out event returns 409 event_started."""
    event = make_past_event(seats_available=0)
    response = auth_client.post(_book_url(event.id), {"tickets": 1}, format="json")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "event_started"


@pytest.mark.django_db
def test_book_uses_injected_clock_for_started_check(auth_client, fixed_clock) -> None:
    """Advancing FixedClock past starts_at turns a bookable event into 409 event_started."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(hours=1), seats_available=10)
    assert auth_client.post(_book_url(event.id), {"tickets": 1}, format="json").status_code == 201
    fixed_clock.advance(timedelta(hours=1))
    second = auth_client.post(_book_url(event.id), {"tickets": 1}, format="json")
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "event_started"


@pytest.mark.django_db
def test_price_snapshot_survives_later_admin_price_change(
    auth_client, admin_client, fixed_clock
) -> None:
    """Booking retains the ticket price at booking time after an admin PUT changes price."""
    event = make_event(code="SNAP-1", ticket_price=Decimal("30.00"), seats_available=10)
    book_res = auth_client.post(_book_url(event.id), {"tickets": 2}, format="json")
    assert book_res.status_code == 201

    put_res = admin_client.put(
        f"/api/events/{event.id}",
        {
            "code": "SNAP-1",
            "name": event.name,
            "venue": event.venue,
            "category": Category.CONCERT,
            "starts_at": (fixed_clock.now() + timedelta(days=7)).isoformat().replace("+00:00", "Z"),
            "ticket_price": "99.00",
        },
        format="json",
    )
    assert put_res.status_code == 200

    reloaded = Booking.objects.get(pk=book_res.json()["id"])
    assert reloaded.unit_price == Decimal("30.00")
    assert reloaded.total_price == Decimal("60.00")


@pytest.mark.django_db
def test_get_on_book_route_returns_405_envelope(auth_client) -> None:
    """GET /api/events/{id}/book returns 405 method_not_allowed envelope."""
    event = make_event()
    response = auth_client.get(_book_url(event.id))
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


@pytest.mark.django_db
def test_trailing_slash_returns_404_envelope(auth_client) -> None:
    """Trailing slash on book route returns catch-all 404 JSON envelope."""
    event = make_event()
    response = auth_client.post(f"{_book_url(event.id)}/", {"tickets": 1}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_error_responses_use_error_envelope(auth_client) -> None:
    """Booking error responses wrap code and message in the standard error envelope."""
    response = auth_client.post(_book_url(999_999), {"tickets": 1}, format="json")
    body = response.json()
    assert set(body.keys()) == {"error"}
    assert set(body["error"].keys()) == {"code", "message"}

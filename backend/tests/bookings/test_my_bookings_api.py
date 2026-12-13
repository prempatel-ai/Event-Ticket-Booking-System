"""Tests for GET /api/bookings/me."""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.bookings.constants import Status
from apps.events.constants import Category
from tests.factories import make_booking, make_event, make_past_event, make_user
from tests.helpers import table_queries

MY_BOOKINGS_URL = "/api/bookings/me"


@pytest.mark.django_db
def test_anonymous_gets_401_not_authenticated(api_client) -> None:
    """Unauthenticated GET /api/bookings/me returns 401 not_authenticated."""
    response = api_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client) -> None:
    """Invalid Bearer token returns 401 invalid_token."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer bad.jwt.token")
    response = api_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_returns_only_own_bookings(auth_client, user, fixed_clock) -> None:
    """Regular users see only bookings they created."""
    own = make_booking(user=user)
    make_booking(user=make_user())

    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [own.id]


@pytest.mark.django_db
def test_admin_sees_only_own_bookings(admin_client, admin_user, fixed_clock) -> None:
    """Admins see only their own bookings on /api/bookings/me."""
    own = make_booking(user=admin_user)
    make_booking(user=make_user())

    response = admin_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [own.id]


@pytest.mark.django_db
def test_newest_first(auth_client, user, fixed_clock) -> None:
    """Bookings are ordered newest booked_at first with descending id tie-breaker."""
    t1 = fixed_clock.now()
    t2 = t1 + timedelta(hours=1)
    oldest = make_booking(user=user, booked_at=t1)
    tie_a = make_booking(user=user, booked_at=t2)
    tie_b = make_booking(user=user, booked_at=t2)

    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [tie_b.id, tie_a.id, oldest.id]


@pytest.mark.django_db
def test_includes_cancelled_with_cancelled_at(auth_client, user, fixed_clock) -> None:
    """Cancelled bookings remain visible in /api/bookings/me with cancelled_at timestamp."""
    cancelled = make_booking(user=user, status=Status.CANCELLED, booked_at=fixed_clock.now())
    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    item = response.json()[0]
    assert item["id"] == cancelled.id
    assert item["status"] == Status.CANCELLED
    assert item["cancelled_at"] is not None


@pytest.mark.django_db
def test_includes_bookings_for_started_events(auth_client, user, fixed_clock) -> None:
    """Bookings for events that already started are still included."""
    past = make_past_event()
    booking = make_booking(user=user, event=past)
    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [booking.id]


@pytest.mark.django_db
def test_empty_list_returns_empty_array(auth_client) -> None:
    """Users with zero bookings receive 200 and an empty JSON array."""
    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_response_is_plain_array_matching_api_md_booking_object(
    auth_client, user, fixed_clock
) -> None:
    """Response is a bare JSON list of exact BookingSerializer objects."""
    make_booking(user=user)
    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert list(body[0].keys()) == [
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


@pytest.mark.django_db
def test_embedded_event_summary_fields(auth_client, user, fixed_clock) -> None:
    """Each booking embeds exact summary keys for its event."""
    event = make_event(
        code="EMB-1",
        name="Embedded Event",
        venue="Main Stage",
        description="Should not leak into booking summary.",
        street_address="12 MG Road",
        city="Pune",
        state="Maharashtra",
    )
    make_booking(user=user, event=event)
    response = auth_client.get(MY_BOOKINGS_URL)
    assert response.status_code == 200
    summary = response.json()[0]["event"]
    assert list(summary.keys()) == ["id", "code", "name", "venue", "starts_at"]
    assert summary["code"] == "EMB-1"
    assert summary["name"] == "Embedded Event"
    assert summary["venue"] == "Main Stage"
    assert summary["starts_at"].endswith("Z")


@pytest.mark.django_db
def test_can_cancel_true_for_confirmed_future_booking(auth_client, user, fixed_clock) -> None:
    """Confirmed bookings for future events report can_cancel=True."""
    make_booking(user=user, status=Status.CONFIRMED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is True


@pytest.mark.django_db
def test_can_cancel_false_for_cancelled_booking(auth_client, user, fixed_clock) -> None:
    """Cancelled bookings report can_cancel=False."""
    make_booking(user=user, status=Status.CANCELLED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is False


@pytest.mark.django_db
def test_can_cancel_false_when_event_started(auth_client, user, fixed_clock) -> None:
    """Confirmed bookings for past events report can_cancel=False."""
    make_booking(user=user, event=make_past_event(), status=Status.CONFIRMED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is False


@pytest.mark.django_db
def test_can_cancel_false_when_event_starts_exactly_now(auth_client, user, fixed_clock) -> None:
    """Events starting exactly at clock.now() report can_cancel=False."""
    event = make_event(starts_at=fixed_clock.now())
    make_booking(user=user, event=event, status=Status.CONFIRMED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is False


@pytest.mark.django_db
def test_can_cancel_true_one_microsecond_before_start(auth_client, user, fixed_clock) -> None:
    """Events starting 1 microsecond after clock.now() report can_cancel=True."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(microseconds=1))
    make_booking(user=user, event=event, status=Status.CONFIRMED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is True


@pytest.mark.django_db
def test_can_cancel_flips_when_clock_advances(auth_client, user, fixed_clock) -> None:
    """Advancing FixedClock past starts_at flips can_cancel in GET /api/bookings/me."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(hours=1))
    make_booking(user=user, event=event, status=Status.CONFIRMED)
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is True
    fixed_clock.advance(timedelta(hours=1))
    assert auth_client.get(MY_BOOKINGS_URL).json()[0]["can_cancel"] is False


@pytest.mark.django_db
def test_price_snapshot_survives_admin_price_change(auth_client, admin_client, fixed_clock) -> None:
    """Booking price snapshot stays at original price after admin PUT edits ticket_price."""
    event = make_event(code="SNAP-ME", ticket_price=Decimal("30.00"), seats_available=10)
    assert (
        auth_client.post(f"/api/events/{event.id}/book", {"tickets": 2}, format="json").status_code
        == 201
    )

    put_res = admin_client.put(
        f"/api/events/{event.id}",
        {
            "code": "SNAP-ME",
            "name": event.name,
            "venue": event.venue,
            "category": Category.CONCERT,
            "starts_at": (fixed_clock.now() + timedelta(days=7)).isoformat().replace("+00:00", "Z"),
            "ticket_price": "99.00",
        },
        format="json",
    )
    assert put_res.status_code == 200

    items = auth_client.get(MY_BOOKINGS_URL).json()
    assert items[0]["unit_price"] == "30.00"
    assert items[0]["total_price"] == "60.00"


@pytest.mark.django_db
def test_query_count_is_constant_for_1_and_20_bookings(auth_client, user, fixed_clock) -> None:
    """Booking query count stays O(1) (at most 1 booking/event query) for 1 and 20 rows."""
    event = make_event()
    make_booking(user=user, event=event)
    with CaptureQueriesContext(connection) as one_ctx:
        assert auth_client.get(MY_BOOKINGS_URL).status_code == 200
    one_booking_queries = len(table_queries(one_ctx, "bookings_booking"))

    for idx in range(19):
        make_booking(user=user, event=make_event(code=f"PERF-{idx}"))

    with CaptureQueriesContext(connection) as many_ctx:
        res = auth_client.get(MY_BOOKINGS_URL)
    assert res.status_code == 200
    assert len(res.json()) == 20
    many_booking_queries = len(table_queries(many_ctx, "bookings_booking"))
    assert one_booking_queries == many_booking_queries == 1


@pytest.mark.django_db
def test_query_params_are_ignored(auth_client, user, fixed_clock) -> None:
    """Extra query parameters on /api/bookings/me are ignored without error."""
    booking = make_booking(user=user)
    response = auth_client.get(f"{MY_BOOKINGS_URL}?status=cancelled&page=2")
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [booking.id]


@pytest.mark.django_db
def test_post_returns_405_envelope(auth_client) -> None:
    """POST /api/bookings/me returns 405 method_not_allowed envelope."""
    response = auth_client.post(MY_BOOKINGS_URL, {}, format="json")
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


@pytest.mark.django_db
def test_trailing_slash_returns_404_envelope(auth_client) -> None:
    """Trailing slash /api/bookings/me/ hits catch-all 404 envelope."""
    response = auth_client.get(f"{MY_BOOKINGS_URL}/")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"

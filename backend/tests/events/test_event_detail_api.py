"""API tests for public GET /api/events/{id} detail endpoint with lineup."""

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from tests.factories import make_booking, make_event, make_past_event, make_performer, make_user
from tests.helpers import table_queries

DETAIL_KEYS = [
    "id",
    "code",
    "name",
    "description",
    "venue",
    "street_address",
    "city",
    "state",
    "category",
    "starts_at",
    "ticket_price",
    "seats_available",
    "has_started",
    "is_sold_out",
    "lineup",
]


@pytest.mark.django_db
def test_anonymous_gets_200(api_client, fixed_clock) -> None:
    """Anonymous visitors can fetch event detail without an Authorization header."""
    event = make_event(code="DET-ANON")
    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 200
    assert response.json()["id"] == event.id


@pytest.mark.django_db
def test_authenticated_and_admin_get_200(auth_client, admin_client, fixed_clock) -> None:
    """Both regular authenticated users and staff admins receive 200 on event detail."""
    event = make_event(code="DET-AUTH")
    assert auth_client.get(f"/api/events/{event.id}").status_code == 200
    assert admin_client.get(f"/api/events/{event.id}").status_code == 200


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client, fixed_clock) -> None:
    """Sending a malformed or expired Bearer token to public detail still returns 401."""
    event = make_event(code="DET-TOK")
    api_client.credentials(HTTP_AUTHORIZATION="Bearer not-a-jwt-token")
    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_response_has_event_fields_in_order_then_lineup(api_client, fixed_clock) -> None:
    """Event detail response returns standard Event fields in exact order followed by lineup."""
    event = make_event(code="DET-SHAPE")
    make_performer(event=event, name="Ada Headliner", role="headliner", sort_order=0)
    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 200
    data = response.json()
    assert list(data.keys()) == DETAIL_KEYS
    assert len(data["lineup"]) == 1
    assert data["lineup"][0]["name"] == "Ada Headliner"


@pytest.mark.django_db
def test_lineup_is_ordered_by_position(api_client, fixed_clock) -> None:
    """Lineup entries in event detail are ordered ascending by sort_order."""
    event = make_event(code="DET-ORD")
    make_performer(event=event, name="Third", sort_order=2)
    make_performer(event=event, name="First", sort_order=0)
    make_performer(event=event, name="Second", sort_order=1)

    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 200
    names = [item["name"] for item in response.json()["lineup"]]
    assert names == ["First", "Second", "Third"]


@pytest.mark.django_db
def test_event_without_lineup_returns_empty_array(api_client, fixed_clock) -> None:
    """Events with no lineup members return lineup: []."""
    event = make_event(code="DET-EMPTY")
    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 200
    assert response.json()["lineup"] == []


@pytest.mark.django_db
def test_started_event_is_still_readable_with_has_started_true(api_client, fixed_clock) -> None:
    """Past/started events remain readable by ID with has_started: true."""
    past_event = make_past_event(code="DET-PAST")
    response = api_client.get(f"/api/events/{past_event.id}")
    assert response.status_code == 200
    assert response.json()["has_started"] is True


@pytest.mark.django_db
@pytest.mark.parametrize("bad_id", ["999999999", "99999999999999999999999", "abc"])
def test_unknown_huge_and_non_integer_ids_return_404_envelope(api_client, bad_id: str) -> None:
    """Missing, out-of-range bigint, and non-integer IDs all return 404 not_found envelope."""
    response = api_client.get(f"/api/events/{bad_id}")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_query_count_is_constant_for_0_and_10_lineup_members(api_client, fixed_clock) -> None:
    """Fetching event detail executes a constant query count regardless of lineup size."""
    empty_event = make_event(code="DET-Q0")
    full_event = make_event(code="DET-Q10")
    for idx in range(10):
        make_performer(event=full_event, name=f"Artist {idx}", sort_order=idx)

    with CaptureQueriesContext(connection) as ctx_zero:
        assert api_client.get(f"/api/events/{empty_event.id}").status_code == 200
    with CaptureQueriesContext(connection) as ctx_ten:
        assert api_client.get(f"/api/events/{full_event.id}").status_code == 200

    assert len(table_queries(ctx_zero, "events_")) == len(table_queries(ctx_ten, "events_"))
    assert len(table_queries(ctx_zero, "events_")) == 2


@pytest.mark.django_db
def test_get_does_not_expose_other_users_data(api_client, fixed_clock) -> None:
    """Event detail never includes user or booking records."""
    other_user = make_user(email="private-buyer@example.com")
    event = make_event(code="DET-PRIV", seats_available=20)
    make_booking(user=other_user, event=event, tickets=2)

    response = api_client.get(f"/api/events/{event.id}")
    assert response.status_code == 200
    raw = response.content.decode("utf-8")
    assert "private-buyer@example.com" not in raw
    assert "bookings" not in response.json()

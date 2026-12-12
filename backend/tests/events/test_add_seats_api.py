"""Tests for POST /api/events/{id}/add-seats."""

import json

import pytest

from apps.common.validators import INT32_MAX, MAX_SEATS
from tests.factories import make_event, make_past_event


def _add_seats_url(event_id: int | str) -> str:
    """Return the /api/events/{id}/add-seats URL for the given identifier."""
    return f"/api/events/{event_id}/add-seats"


@pytest.mark.django_db
def test_anonymous_401(api_client) -> None:
    """Unauthenticated add-seats request returns 401 not_authenticated."""
    event = make_event()
    response = api_client.post(_add_seats_url(event.id), {"seats": 10}, format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_regular_user_403(auth_client) -> None:
    """Non-staff user receives 403 permission_denied."""
    event = make_event(seats_available=10)
    response = auth_client.post(_add_seats_url(event.id), {"seats": 10}, format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"
    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_regular_user_unknown_id_403(auth_client) -> None:
    """Non-staff user gets 403 even for an unknown event id."""
    response = auth_client.post(_add_seats_url(999_999), {"seats": 10}, format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_admin_200_increments_and_returns_event(admin_client) -> None:
    """Authenticated admin increments seats and receives 200 with updated event."""
    event = make_event(seats_available=25)
    response = admin_client.post(_add_seats_url(event.id), {"seats": 50}, format="json")
    assert response.status_code == 200
    assert response.json()["seats_available"] == 75
    event.refresh_from_db()
    assert event.seats_available == 75


@pytest.mark.django_db
def test_response_matches_event_object_shape(admin_client) -> None:
    """200 response matches the exact EventSerializer field order and formats."""
    event = make_event(seats_available=5)
    response = admin_client.post(_add_seats_url(event.id), {"seats": 5}, format="json")
    assert response.status_code == 200
    assert list(response.json().keys()) == [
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
    ]


@pytest.mark.django_db
def test_repeated_calls_accumulate(admin_client) -> None:
    """Multiple add-seats requests accumulate cleanly."""
    event = make_event(seats_available=10)
    first = admin_client.post(_add_seats_url(event.id), {"seats": 20}, format="json")
    second = admin_client.post(_add_seats_url(event.id), {"seats": 30}, format="json")
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["seats_available"] == 60


@pytest.mark.django_db
def test_sold_out_event_becomes_available(admin_client) -> None:
    """Adding seats to a sold-out event flips is_sold_out to False."""
    event = make_event(seats_available=0)
    response = admin_client.post(_add_seats_url(event.id), {"seats": 10}, format="json")
    assert response.status_code == 200
    assert response.json()["seats_available"] == 10
    assert response.json()["is_sold_out"] is False


@pytest.mark.django_db
def test_started_event_allowed(admin_client, fixed_clock) -> None:
    """Admins may also add seats to already-started events."""
    past = make_past_event(seats_available=5)
    response = admin_client.post(_add_seats_url(past.id), {"seats": 15}, format="json")
    assert response.status_code == 200
    assert response.json()["seats_available"] == 20
    assert response.json()["has_started"] is True


@pytest.mark.django_db
def test_unknown_id_404_even_with_invalid_body(admin_client) -> None:
    """Existence check (404) runs before request body validation (400)."""
    response = admin_client.post(_add_seats_url(999_999), {"seats": 0}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_404_not_500(admin_client) -> None:
    """Huge ids beyond 64-bit integer range return 404 cleanly."""
    huge_id = 99_999_999_999_999_999_999_999
    response = admin_client.post(_add_seats_url(huge_id), {"seats": 10}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "bad_seats",
    [0, -1, 1.5, 2.0, "5", True, False, None, [], {}],
)
def test_seats_strict_integer_table(admin_client, bad_seats) -> None:
    """Every invalid integer form is rejected with 400 on fields.seats."""
    event = make_event(seats_available=10)
    response = admin_client.post(
        _add_seats_url(event.id),
        data=json.dumps({"seats": bad_seats}),
        content_type="application/json",
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert "seats" in body["error"]["fields"]


@pytest.mark.django_db
def test_seats_missing_field_returns_400(admin_client) -> None:
    """Omitting seats returns 400 validation_error on fields.seats."""
    event = make_event(seats_available=10)
    response = admin_client.post(_add_seats_url(event.id), {}, format="json")
    assert response.status_code == 400
    assert "seats" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_seats_above_max_returns_400(admin_client) -> None:
    """Requesting more than MAX_SEATS per call fails with 400 fields.seats."""
    event = make_event(seats_available=10)
    response = admin_client.post(_add_seats_url(event.id), {"seats": MAX_SEATS + 1}, format="json")
    assert response.status_code == 400
    assert "seats" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_exact_max_1000000_accepted(admin_client) -> None:
    """Exactly MAX_SEATS (1,000,000) is accepted."""
    event = make_event(seats_available=10)
    response = admin_client.post(_add_seats_url(event.id), {"seats": MAX_SEATS}, format="json")
    assert response.status_code == 200
    assert response.json()["seats_available"] == 10 + MAX_SEATS


@pytest.mark.django_db
def test_capacity_overflow_returns_400_fields_seats_and_seats_unchanged(admin_client) -> None:
    """Overflowing 32-bit integer seats returns 400 fields.seats and preserves seats."""
    event = make_event(seats_available=INT32_MAX - 10)
    response = admin_client.post(_add_seats_url(event.id), {"seats": 11}, format="json")
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]["seats"] == [
        "Adding this many seats would exceed the maximum capacity."
    ]
    event.refresh_from_db()
    assert event.seats_available == INT32_MAX - 10


@pytest.mark.django_db
def test_get_add_seats_returns_405_envelope(admin_client) -> None:
    """GET /api/events/{id}/add-seats returns 405 method_not_allowed envelope."""
    event = make_event()
    response = admin_client.get(_add_seats_url(event.id))
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"

"""Table-driven permission matrix tests across all Phase 4 admin event endpoints."""

from datetime import timedelta

import pytest

from apps.events.constants import Category
from tests.factories import make_event


def _valid_create_body(fixed_clock) -> dict:
    """Return a valid POST /api/events request body."""
    starts_at = (fixed_clock.now() + timedelta(days=5)).isoformat().replace("+00:00", "Z")
    return {
        "code": "MTX-2027",
        "name": "Matrix Show",
        "venue": "Main Arena",
        "category": Category.CONCERT,
        "starts_at": starts_at,
        "ticket_price": "35.00",
        "seats_available": 50,
    }


def _valid_put_body(fixed_clock) -> dict:
    """Return a valid PUT /api/events/{id} request body."""
    starts_at = (fixed_clock.now() + timedelta(days=6)).isoformat().replace("+00:00", "Z")
    return {
        "code": "MTX-UPD",
        "name": "Matrix Updated",
        "venue": "Updated Arena",
        "category": Category.CONFERENCE,
        "starts_at": starts_at,
        "ticket_price": "45.00",
    }


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("method", "url_template", "body_kind", "admin_status"),
    [
        ("post", "/api/events", "create", 201),
        ("put", "/api/events/{id}", "put", 200),
        ("delete", "/api/events/{id}", "none", 204),
        ("post", "/api/events/{id}/add-seats", "add_seats", 200),
    ],
)
@pytest.mark.parametrize("role", ["anon", "user", "admin"])
def test_event_write_permission_matrix(
    api_client,
    auth_client,
    admin_client,
    fixed_clock,
    method: str,
    url_template: str,
    body_kind: str,
    admin_status: int,
    role: str,
) -> None:
    """Verify anon -> 401, user -> 403, and admin -> 2xx for every admin write endpoint."""
    event = make_event(code="MTX-TARGET")
    url = url_template.format(id=event.id)
    bodies = {
        "create": _valid_create_body(fixed_clock),
        "put": _valid_put_body(fixed_clock),
        "add_seats": {"seats": 10},
        "none": None,
    }
    clients = {"anon": api_client, "user": auth_client, "admin": admin_client}
    expected_status = {"anon": 401, "user": 403, "admin": admin_status}[role]

    client = clients[role]
    body = bodies[body_kind]
    if body is None:
        response = getattr(client, method)(url)
    else:
        response = getattr(client, method)(url, body, format="json")

    assert response.status_code == expected_status
    if role == "anon":
        assert response.json()["error"]["code"] == "not_authenticated"
    elif role == "user":
        assert response.json()["error"]["code"] == "permission_denied"

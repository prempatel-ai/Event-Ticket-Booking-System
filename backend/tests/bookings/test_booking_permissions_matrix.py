"""Permission matrix tests for booking endpoints."""

import pytest

from tests.factories import make_event


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("role", "expected_status"),
    [
        ("anon", 401),
        ("user", 201),
        ("admin", 201),
    ],
)
def test_book_endpoint_permission_matrix(
    api_client,
    auth_client,
    admin_client,
    fixed_clock,
    role: str,
    expected_status: int,
) -> None:
    """POST /api/events/{id}/book allows authenticated users/admins and rejects anonymous."""
    event = make_event(seats_available=10)
    clients = {"anon": api_client, "user": auth_client, "admin": admin_client}
    response = clients[role].post(f"/api/events/{event.id}/book", {"tickets": 1}, format="json")
    assert response.status_code == expected_status
    if role == "anon":
        assert response.json()["error"]["code"] == "not_authenticated"

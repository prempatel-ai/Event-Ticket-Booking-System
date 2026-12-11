"""Fuzz and robustness tests for Phase 4 admin event write endpoints."""

import json
from datetime import timedelta

import pytest

from apps.events.constants import Category
from tests.factories import make_event

FUZZ_VALUES = [
    "",
    "x" * 5000,
    "🎵 Café 東京 🚀",
    10**30,
    {"nested": [1, 2]},
    None,
]

SCALAR_OR_INVALID_ROOT_BODIES = [
    "just a string",
    12345,
    [1, 2, 3],
    None,
]


def _base_create_payload(fixed_clock) -> dict:
    """Build a valid POST /api/events base payload."""
    starts_at = (fixed_clock.now() + timedelta(days=5)).isoformat().replace("+00:00", "Z")
    return {
        "code": "FUZZ-1",
        "name": "Fuzz Event",
        "venue": "Fuzz Hall",
        "category": Category.SPORTS,
        "starts_at": starts_at,
        "ticket_price": "20.00",
        "seats_available": 50,
    }


def _assert_safe_write_response(response) -> None:
    """Assert endpoint handles payload safely without a 500 error."""
    assert response.status_code != 500
    assert response.status_code in (200, 201, 400)
    if response.status_code == 400:
        assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "field",
    ["code", "name", "venue", "category", "starts_at", "ticket_price", "seats_available"],
)
@pytest.mark.parametrize("fuzz_value", FUZZ_VALUES)
def test_create_fuzz_each_field_never_500(
    admin_client, fixed_clock, field: str, fuzz_value
) -> None:
    """Fuzzed field values on POST /api/events never trigger a 500 response."""
    payload = _base_create_payload(fixed_clock)
    payload[field] = fuzz_value
    response = admin_client.post(
        "/api/events", data=json.dumps(payload), content_type="application/json"
    )
    _assert_safe_write_response(response)


@pytest.mark.django_db
@pytest.mark.parametrize(
    "field",
    ["code", "name", "venue", "category", "starts_at", "ticket_price", "seats_available"],
)
@pytest.mark.parametrize("fuzz_value", FUZZ_VALUES)
def test_put_fuzz_each_field_never_500(admin_client, fixed_clock, field: str, fuzz_value) -> None:
    """Fuzzed field values on PUT /api/events/{id} never trigger a 500 response."""
    event = make_event(code="FUZZ-PUT-TARGET")
    payload = _base_create_payload(fixed_clock)
    payload.pop("seats_available")
    payload["code"] = "FUZZ-PUT-NEW"
    payload[field] = fuzz_value
    response = admin_client.put(
        f"/api/events/{event.id}", data=json.dumps(payload), content_type="application/json"
    )
    _assert_safe_write_response(response)


@pytest.mark.django_db
@pytest.mark.parametrize("fuzz_value", FUZZ_VALUES)
def test_add_seats_fuzz_never_500(admin_client, fuzz_value) -> None:
    """Fuzzed seats values on POST /api/events/{id}/add-seats always return 400."""
    event = make_event(code="FUZZ-SEATS")
    response = admin_client.post(
        f"/api/events/{event.id}/add-seats",
        data=json.dumps({"seats": fuzz_value}),
        content_type="application/json",
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
@pytest.mark.parametrize("method", ["post", "put"])
@pytest.mark.parametrize("root_body", SCALAR_OR_INVALID_ROOT_BODIES)
def test_non_object_json_bodies_return_400_on_write_endpoints(
    admin_client, method: str, root_body
) -> None:
    """Non-object JSON bodies return 400 validation_error across write endpoints."""
    event = make_event(code="FUZZ-ROOT")
    url = "/api/events" if method == "post" else f"/api/events/{event.id}"
    response = getattr(admin_client, method)(
        url, data=json.dumps(root_body), content_type="application/json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"

    if method == "post":
        seats_res = admin_client.post(
            f"/api/events/{event.id}/add-seats",
            data=json.dumps(root_body),
            content_type="application/json",
        )
        assert seats_res.status_code == 400
        assert seats_res.json()["error"]["code"] == "validation_error"

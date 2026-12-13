"""Tests for POST /api/events."""

import json
from datetime import timedelta

import pytest

from apps.common.validators import MAX_SEATS
from apps.events.constants import DUPLICATE_CODE_MESSAGE, Category
from apps.events.models import Event
from apps.events.serializers import EventWriteSerializer
from tests.factories import make_event

EVENTS_URL = "/api/events"


def _valid_payload(fixed_clock, **overrides) -> dict:
    """Return a valid POST /api/events JSON payload."""
    starts_at = (fixed_clock.now() + timedelta(days=10)).isoformat().replace("+00:00", "Z")
    payload: dict = {
        "code": "rock-2027",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": Category.CONCERT,
        "starts_at": starts_at,
        "ticket_price": "49.99",
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_anonymous_gets_401(api_client, fixed_clock) -> None:
    """Unauthenticated POST /api/events returns 401 not_authenticated."""
    response = api_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client, fixed_clock) -> None:
    """Malformed Bearer token returns 401 invalid_token."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer invalid.token")
    response = api_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_regular_user_gets_403_permission_denied(auth_client, fixed_clock) -> None:
    """Authenticated non-staff user receives 403 permission_denied."""
    response = auth_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"
    assert Event.objects.count() == 0


@pytest.mark.django_db
def test_regular_user_with_invalid_body_gets_403_not_400(auth_client) -> None:
    """Permission check runs before body validation for non-staff users."""
    response = auth_client.post(EVENTS_URL, {"seats_available": "bad"}, format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_admin_gets_201(admin_client, fixed_clock) -> None:
    """Authenticated staff admin can create an event and gets 201."""
    response = admin_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 201


@pytest.mark.django_db
def test_returns_event_object_matching_api_md(admin_client, fixed_clock) -> None:
    """201 response matches docs/api.md event object keys and values."""
    response = admin_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 201
    data = response.json()
    assert list(data.keys()) == [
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
    assert data["has_started"] is False
    assert data["is_sold_out"] is False


@pytest.mark.django_db
def test_event_is_persisted(admin_client, fixed_clock) -> None:
    """Created event is stored in PostgreSQL with exact fields."""
    response = admin_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 201
    event = Event.objects.get(pk=response.json()["id"])
    assert event.name == "Rock Night"
    assert event.seats_available == 100


@pytest.mark.django_db
def test_code_stored_and_returned_normalized(admin_client, fixed_clock) -> None:
    """Leading/trailing whitespace and lowercase code are trimmed and uppercased."""
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, code=" rock-1 "), format="json"
    )
    assert response.status_code == 201
    assert response.json()["code"] == "ROCK-1"
    assert Event.objects.get(pk=response.json()["id"]).code == "ROCK-1"


@pytest.mark.django_db
def test_past_starts_at_allowed_and_has_started_true(admin_client, fixed_clock) -> None:
    """Admins may create events with past starts_at and response sets has_started True."""
    past = (fixed_clock.now() - timedelta(hours=2)).isoformat().replace("+00:00", "Z")
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, starts_at=past), format="json"
    )
    assert response.status_code == 201
    assert response.json()["has_started"] is True


@pytest.mark.django_db
def test_zero_seats_allowed_and_is_sold_out_true(admin_client, fixed_clock) -> None:
    """Creating an event with 0 seats is allowed and returns is_sold_out True."""
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, seats_available=0), format="json"
    )
    assert response.status_code == 201
    assert response.json()["seats_available"] == 0
    assert response.json()["is_sold_out"] is True


@pytest.mark.django_db
def test_unknown_fields_ignored(admin_client, fixed_clock) -> None:
    """Unknown fields in payload are ignored safely."""
    payload = _valid_payload(
        fixed_clock,
        id=999999,
        has_started=True,
        is_staff=True,
        created_at="1999-01-01T00:00:00Z",
    )
    response = admin_client.post(EVENTS_URL, payload, format="json")
    assert response.status_code == 201
    data = response.json()
    assert data["id"] != 999999
    assert data["has_started"] is False


@pytest.mark.django_db
def test_duplicate_code_returns_400_fields_code_with_message(admin_client, fixed_clock) -> None:
    """Duplicate event code returns 400 validation_error on fields.code."""
    make_event(code="ROCK-2027")
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, code="ROCK-2027"), format="json"
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
@pytest.mark.parametrize("variant", ["rock-2027", "  ROCK-2027  ", "  rOcK-2027 "])
def test_duplicate_code_variants_return_400(admin_client, fixed_clock, variant: str) -> None:
    """Case and whitespace code variants are rejected as duplicates."""
    make_event(code="ROCK-2027")
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, code=variant), format="json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
def test_duplicate_code_race_returns_400_not_500(admin_client, fixed_clock, monkeypatch) -> None:
    """If pre-check misses a concurrent insert, DB IntegrityError maps to 400 fields.code."""
    make_event(code="RACE-1")
    monkeypatch.setattr(EventWriteSerializer, "_code_taken", lambda self, value: False)
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, code="RACE-1"), format="json"
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "missing_field",
    ["name", "venue", "category", "starts_at", "ticket_price", "seats_available"],
)
def test_each_missing_required_field_returns_400(
    admin_client, fixed_clock, missing_field: str
) -> None:
    """Omitting any of the six required create fields returns 400 without persisting."""
    payload = _valid_payload(fixed_clock)
    payload.pop(missing_field)
    response = admin_client.post(EVENTS_URL, payload, format="json")
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert missing_field in body["error"]["fields"]
    assert Event.objects.count() == 0


@pytest.mark.django_db
def test_multiple_errors_reported_together(admin_client) -> None:
    """Multiple invalid fields are reported together in fields."""
    response = admin_client.post(
        EVENTS_URL,
        {"code": "", "category": "invalid", "ticket_price": "-1"},
        format="json",
    )
    assert response.status_code == 400
    fields = response.json()["error"]["fields"]
    assert {"code", "category", "ticket_price", "seats_available"} <= set(fields.keys())


@pytest.mark.django_db
def test_naive_starts_at_rejected(admin_client, fixed_clock) -> None:
    """Naive datetime without timezone offset is rejected on starts_at."""
    response = admin_client.post(
        EVENTS_URL,
        _valid_payload(fixed_clock, starts_at="2027-04-01T19:00:00"),
        format="json",
    )
    assert response.status_code == 400
    assert "starts_at" in response.json()["error"]["fields"]
    assert Event.objects.count() == 0


@pytest.mark.django_db
def test_negative_price_rejected(admin_client, fixed_clock) -> None:
    """Negative ticket_price returns 400 on ticket_price."""
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, ticket_price="-0.01"), format="json"
    )
    assert response.status_code == 400
    assert "ticket_price" in response.json()["error"]["fields"]
    assert Event.objects.count() == 0


@pytest.mark.django_db
@pytest.mark.parametrize("cat_value", ["comedy", "movie"])
def test_comedy_and_movie_events_can_be_created_via_api(
    admin_client, fixed_clock, cat_value: str
) -> None:
    """Admins can create comedy and movie events via POST /api/events."""
    response = admin_client.post(
        EVENTS_URL,
        _valid_payload(fixed_clock, code=f"CAT-{cat_value}", category=cat_value),
        format="json",
    )
    assert response.status_code == 201
    assert response.json()["category"] == cat_value


@pytest.mark.django_db
def test_invalid_category_rejected(admin_client, fixed_clock) -> None:
    """Unsupported category returns 400 on category."""
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, category="music"), format="json"
    )
    assert response.status_code == 400
    assert "category" in response.json()["error"]["fields"]
    assert Event.objects.count() == 0


@pytest.mark.django_db
@pytest.mark.parametrize("bad_seats", ["5", 5.5, True, -1, MAX_SEATS + 1, None])
def test_seats_must_be_strict_integer(admin_client, fixed_clock, bad_seats) -> None:
    """Non-integer, boolean, out-of-range, and null seats fail validation."""
    response = admin_client.post(
        EVENTS_URL,
        data=json.dumps(_valid_payload(fixed_clock, seats_available=bad_seats)),
        content_type="application/json",
    )
    assert response.status_code == 400
    assert "seats_available" in response.json()["error"]["fields"]
    assert Event.objects.count() == 0


@pytest.mark.django_db
def test_non_object_json_body_returns_400(admin_client) -> None:
    """JSON array payload returns 400 validation_error envelope."""
    response = admin_client.post(
        EVENTS_URL, data=json.dumps([1, 2, 3]), content_type="application/json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_malformed_json_returns_400_envelope(admin_client) -> None:
    """Malformed JSON body returns 400 validation_error envelope."""
    response = admin_client.post(EVENTS_URL, data="{bad-json", content_type="application/json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_wrong_content_type_returns_400_envelope(admin_client) -> None:
    """Unsupported Content-Type returns 400 validation_error envelope."""
    response = admin_client.post(EVENTS_URL, data="code=X", content_type="text/plain")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"


@pytest.mark.django_db
def test_post_to_events_trailing_slash_returns_404_envelope(admin_client, fixed_clock) -> None:
    """POST /api/events/ with trailing slash returns 404 JSON envelope."""
    response = admin_client.post(f"{EVENTS_URL}/", _valid_payload(fixed_clock), format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_create_with_all_new_fields_returns_them_in_response_and_persists(
    admin_client, fixed_clock
) -> None:
    """POST /api/events persists and returns description, street_address, city, and state."""
    payload = _valid_payload(
        fixed_clock,
        description="Live stand-up comedy.\nDoors open at 7 PM.",
        street_address="12 MG Road",
        city="Pune",
        state="Maharashtra",
    )
    response = admin_client.post(EVENTS_URL, payload, format="json")
    assert response.status_code == 201
    data = response.json()
    assert data["description"] == "Live stand-up comedy.\nDoors open at 7 PM."
    assert data["street_address"] == "12 MG Road"
    assert data["city"] == "Pune"
    assert data["state"] == "Maharashtra"
    event = Event.objects.get(pk=data["id"])
    assert event.description == data["description"]
    assert event.street_address == "12 MG Road"
    assert event.city == "Pune"
    assert event.state == "Maharashtra"


@pytest.mark.django_db
def test_create_without_new_fields_returns_empty_strings(admin_client, fixed_clock) -> None:
    """Omitting optional text fields returns empty strings in the 201 response."""
    response = admin_client.post(EVENTS_URL, _valid_payload(fixed_clock), format="json")
    assert response.status_code == 201
    data = response.json()
    assert data["description"] == ""
    assert data["street_address"] == ""
    assert data["city"] == ""
    assert data["state"] == ""


@pytest.mark.django_db
def test_create_without_code_returns_generated_code_in_response(admin_client, fixed_clock) -> None:
    """POST /api/events without code generates a normalized unique <PREFIX>-<4 chars> code."""
    payload = _valid_payload(fixed_clock, name="Laugh Riot Live")
    payload.pop("code")
    response = admin_client.post(EVENTS_URL, payload, format="json")
    assert response.status_code == 201
    data = response.json()
    assert data["code"].startswith("LR-")
    assert len(data["code"]) == 7


@pytest.mark.django_db
def test_create_with_code_uses_supplied_normalized_code(admin_client, fixed_clock) -> None:
    """Supplying code on create stores and returns the trimmed uppercased code."""
    response = admin_client.post(
        EVENTS_URL, _valid_payload(fixed_clock, code=" custom-99 "), format="json"
    )
    assert response.status_code == 201
    assert response.json()["code"] == "CUSTOM-99"


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("field_name", "limit"),
    [("description", 500), ("street_address", 200), ("city", 100), ("state", 100)],
)
def test_create_oversized_text_fields_return_400_with_field_keys(
    admin_client, fixed_clock, field_name: str, limit: int
) -> None:
    """Oversized optional text fields return 400 validation_error on that field key."""
    response = admin_client.post(
        EVENTS_URL,
        _valid_payload(fixed_clock, **{field_name: "Z" * (limit + 1)}),
        format="json",
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert field_name in body["error"]["fields"]

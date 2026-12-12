"""Tests for PUT /api/events/{id}."""

import json
from datetime import timedelta

import pytest

from apps.events.constants import DUPLICATE_CODE_MESSAGE, Category
from apps.events.models import Event
from apps.events.serializers import EventWriteSerializer
from tests.factories import make_event


def _detail_url(event_id: int | str) -> str:
    """Return the /api/events/{id} URL for the given identifier."""
    return f"/api/events/{event_id}"


def _valid_put_payload(fixed_clock, **overrides) -> dict:
    """Build a valid full-replace PUT payload for an event."""
    starts_at = (fixed_clock.now() + timedelta(days=14)).isoformat().replace("+00:00", "Z")
    payload: dict = {
        "code": "upd-2027",
        "name": "Updated Concert",
        "venue": "Grand Hall",
        "category": Category.CONFERENCE,
        "starts_at": starts_at,
        "ticket_price": "89.50",
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_anonymous_401(api_client, fixed_clock) -> None:
    """Unauthenticated PUT returns 401 not_authenticated."""
    event = make_event()
    response = api_client.put(_detail_url(event.id), _valid_put_payload(fixed_clock), format="json")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_regular_user_403(auth_client, fixed_clock) -> None:
    """Non-staff user receives 403 permission_denied."""
    event = make_event()
    response = auth_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_regular_user_unknown_id_gets_403_not_404(auth_client) -> None:
    """Non-staff users receive 403 even on unknown ids and invalid bodies."""
    response = auth_client.put(_detail_url(999_999), {"bad": "data"}, format="json")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_admin_200(admin_client, fixed_clock) -> None:
    """Authenticated staff admin receives 200 on valid PUT."""
    event = make_event()
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 200


@pytest.mark.django_db
def test_full_replace_updates_all_six_fields_and_returns_event(admin_client, fixed_clock) -> None:
    """PUT updates all six editable fields in DB and response."""
    event = make_event(code="INIT-1", seats_available=42)
    payload = _valid_put_payload(fixed_clock, code="  new-code ")
    response = admin_client.put(_detail_url(event.id), payload, format="json")
    assert response.status_code == 200
    data = response.json()
    assert data["code"] == "NEW-CODE"
    assert data["name"] == "Updated Concert"
    assert data["venue"] == "Grand Hall"
    assert data["category"] == Category.CONFERENCE
    assert data["ticket_price"] == "89.50"
    assert data["seats_available"] == 42

    event.refresh_from_db()
    assert event.code == "NEW-CODE"
    assert event.name == "Updated Concert"
    assert event.venue == "Grand Hall"
    assert event.category == Category.CONFERENCE


@pytest.mark.django_db
def test_response_matches_event_object_shape(admin_client, fixed_clock) -> None:
    """PUT response matches the exact EventSerializer field list and order."""
    event = make_event()
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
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
def test_seats_available_unchanged_after_put(admin_client, fixed_clock) -> None:
    """PUT preserves seats_available on the updated event."""
    event = make_event(seats_available=17)
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 200
    assert response.json()["seats_available"] == 17
    event.refresh_from_db()
    assert event.seats_available == 17


@pytest.mark.django_db
def test_put_is_idempotent(admin_client, fixed_clock) -> None:
    """Sending the same valid PUT payload twice returns 200 both times."""
    event = make_event()
    payload = _valid_put_payload(fixed_clock)
    first = admin_client.put(_detail_url(event.id), payload, format="json")
    second = admin_client.put(_detail_url(event.id), payload, format="json")
    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()


@pytest.mark.django_db
@pytest.mark.parametrize("own_code", ["OWN-1", "own-1", "  Own-1 "])
def test_keep_own_code_200(admin_client, fixed_clock, own_code: str) -> None:
    """Keeping an event's own code (including case/whitespace variants) returns 200."""
    event = make_event(code="OWN-1")
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code=own_code), format="json"
    )
    assert response.status_code == 200
    assert response.json()["code"] == "OWN-1"


@pytest.mark.django_db
def test_change_code_to_new_unique_code_200(admin_client, fixed_clock) -> None:
    """Changing code to an unused code succeeds with 200."""
    event = make_event(code="BEFORE-1")
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code="AFTER-1"), format="json"
    )
    assert response.status_code == 200
    assert response.json()["code"] == "AFTER-1"


@pytest.mark.django_db
def test_starts_at_can_move_to_the_past(admin_client, fixed_clock) -> None:
    """PUT allows moving starts_at into the past and flips has_started to True."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(days=5))
    past = (fixed_clock.now() - timedelta(hours=1)).isoformat().replace("+00:00", "Z")
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, starts_at=past), format="json"
    )
    assert response.status_code == 200
    assert response.json()["has_started"] is True


@pytest.mark.django_db
def test_updated_at_changes(admin_client, fixed_clock) -> None:
    """PUT updates the model updated_at timestamp."""
    event = make_event()
    past_ts = event.updated_at - timedelta(minutes=10)
    Event.objects.filter(pk=event.id).update(updated_at=past_ts)
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 200
    event.refresh_from_db()
    assert event.updated_at > past_ts


@pytest.mark.django_db
def test_put_preserves_seats_modified_between_load_and_put(admin_client, fixed_clock) -> None:
    """Seats updated in the DB before PUT executes remain intact after PUT."""
    event = make_event(seats_available=100)
    Event.objects.filter(pk=event.id).update(seats_available=12)
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 200
    assert response.json()["seats_available"] == 12
    event.refresh_from_db()
    assert event.seats_available == 12


@pytest.mark.django_db
@pytest.mark.parametrize(
    "missing_field",
    ["name", "venue", "category", "starts_at", "ticket_price"],
)
def test_missing_each_required_field_returns_400(
    admin_client, fixed_clock, missing_field: str
) -> None:
    """Omitting any of the five required fields fails validation on PUT."""
    event = make_event()
    payload = _valid_put_payload(fixed_clock)
    payload.pop(missing_field)
    response = admin_client.put(_detail_url(event.id), payload, format="json")
    assert response.status_code == 400
    assert missing_field in response.json()["error"]["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("seats_value", [50, "50", None])
def test_seats_available_in_body_returns_400_with_message(
    admin_client, fixed_clock, seats_value
) -> None:
    """Supplying seats_available in PUT returns 400 fields.seats_available."""
    event = make_event(seats_available=20)
    payload = _valid_put_payload(fixed_clock, seats_available=seats_value)
    response = admin_client.put(
        _detail_url(event.id), data=json.dumps(payload), content_type="application/json"
    )
    assert response.status_code == 400
    fields = response.json()["error"]["fields"]
    assert "seats_available" in fields
    if seats_value is not None:
        assert fields["seats_available"] == ["Cannot be changed here. Use add-seats."]
    event.refresh_from_db()
    assert event.seats_available == 20


@pytest.mark.django_db
def test_change_code_to_existing_code_returns_400_fields_code(admin_client, fixed_clock) -> None:
    """PUT changing code to another event's code returns 400 fields.code."""
    make_event(code="OTHER-1")
    event = make_event(code="MINE-1")
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code="OTHER-1"), format="json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
@pytest.mark.parametrize("variant", ["other-1", "  OTHER-1 ", " oThEr-1 "])
def test_change_code_to_existing_code_variants_return_400(
    admin_client, fixed_clock, variant: str
) -> None:
    """Case and whitespace variants of another event's code fail on PUT."""
    make_event(code="OTHER-1")
    event = make_event(code="MINE-1")
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code=variant), format="json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
def test_duplicate_code_race_returns_400_not_500(admin_client, fixed_clock, monkeypatch) -> None:
    """Concurrent code collision on PUT maps IntegrityError to 400 fields.code."""
    make_event(code="TAKEN-9")
    event = make_event(code="MINE-9")
    monkeypatch.setattr(EventWriteSerializer, "_code_taken", lambda self, value: False)
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code="TAKEN-9"), format="json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["fields"]["code"] == [DUPLICATE_CODE_MESSAGE]


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("starts_at", "2027-06-01T12:00:00"),
        ("ticket_price", "-10.00"),
        ("category", "invalid"),
    ],
)
def test_invalid_values_return_400(admin_client, fixed_clock, field: str, value: str) -> None:
    """Invalid field values in PUT fail validation with 400."""
    event = make_event()
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, **{field: value}), format="json"
    )
    assert response.status_code == 400
    assert field in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_other_events_untouched(admin_client, fixed_clock) -> None:
    """Updating one event leaves all other event rows unchanged."""
    other = make_event(code="OTHER-KEEP", name="Keep Me")
    target = make_event(code="TARGET-1")
    response = admin_client.put(
        _detail_url(target.id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 200
    other.refresh_from_db()
    assert other.name == "Keep Me"


@pytest.mark.django_db
def test_unknown_id_returns_404_even_with_invalid_body(admin_client) -> None:
    """Admin PUT on unknown id checks 404 existence before validating request body."""
    response = admin_client.put(_detail_url(999_999), {"ticket_price": "bad"}, format="json")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_unknown_id_returns_404_envelope(admin_client, fixed_clock) -> None:
    """Admin PUT on unknown id returns 404 not_found JSON envelope."""
    response = admin_client.put(
        _detail_url(999_999), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_returns_404_not_500(admin_client, fixed_clock) -> None:
    """Ids exceeding 64-bit PostgreSQL integer range return 404 cleanly."""
    huge_id = 99_999_999_999_999_999_999_999
    response = admin_client.put(
        _detail_url(huge_id), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_non_integer_id_returns_404_envelope(admin_client, fixed_clock) -> None:
    """Non-integer path segment hits catch-all 404 JSON envelope."""
    response = admin_client.put(
        _detail_url("not-an-id"), _valid_put_payload(fixed_clock), format="json"
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_get_event_detail_returns_405_envelope(admin_client) -> None:
    """GET /api/events/{id} returns 405 method_not_allowed envelope."""
    event = make_event()
    response = admin_client.get(_detail_url(event.id))
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


@pytest.mark.django_db
def test_patch_returns_405_envelope(admin_client) -> None:
    """PATCH /api/events/{id} returns 405 method_not_allowed envelope."""
    event = make_event()
    response = admin_client.patch(_detail_url(event.id), {"name": "X"}, format="json")
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"


@pytest.mark.django_db
def test_put_with_all_new_fields_updates_them(admin_client, fixed_clock) -> None:
    """PUT updates description, street_address, city, and state in DB and response."""
    event = make_event(code="UPD-TXT")
    payload = _valid_put_payload(
        fixed_clock,
        code="UPD-TXT",
        description="Updated show description.",
        street_address="45 Linking Road",
        city="Mumbai",
        state="Maharashtra",
    )
    response = admin_client.put(_detail_url(event.id), payload, format="json")
    assert response.status_code == 200
    data = response.json()
    assert data["description"] == "Updated show description."
    assert data["street_address"] == "45 Linking Road"
    assert data["city"] == "Mumbai"
    assert data["state"] == "Maharashtra"
    event.refresh_from_db()
    assert event.description == "Updated show description."
    assert event.street_address == "45 Linking Road"
    assert event.city == "Mumbai"
    assert event.state == "Maharashtra"


@pytest.mark.django_db
def test_put_omitting_code_keeps_current_code(admin_client, fixed_clock) -> None:
    """PUT without code preserves the event's existing code."""
    event = make_event(code="KEEP-ME-1")
    payload = _valid_put_payload(fixed_clock)
    payload.pop("code")
    response = admin_client.put(_detail_url(event.id), payload, format="json")
    assert response.status_code == 200
    assert response.json()["code"] == "KEEP-ME-1"
    event.refresh_from_db()
    assert event.code == "KEEP-ME-1"


@pytest.mark.django_db
def test_put_omitting_optional_text_fields_resets_them_to_empty(admin_client, fixed_clock) -> None:
    """PUT full-replace resets omitted description, street_address, city, and state to ''."""
    event = make_event(
        code="CLR-TXT",
        description="Initial",
        street_address="1 Old Rd",
        city="Pune",
        state="Maharashtra",
    )
    response = admin_client.put(
        _detail_url(event.id), _valid_put_payload(fixed_clock, code="CLR-TXT"), format="json"
    )
    assert response.status_code == 200
    data = response.json()
    assert data["description"] == ""
    assert data["street_address"] == ""
    assert data["city"] == ""
    assert data["state"] == ""
    event.refresh_from_db()
    assert event.description == ""
    assert event.street_address == ""
    assert event.city == ""
    assert event.state == ""


@pytest.mark.django_db
def test_put_update_statement_still_excludes_seats_available_and_includes_new_fields(
    admin_client, fixed_clock
) -> None:
    """SQL UPDATE issued by PUT excludes seats_available and writes the new text fields."""
    from django.db import connection
    from django.test.utils import CaptureQueriesContext

    event = make_event(code="SQL-PUT", seats_available=33)
    payload = _valid_put_payload(
        fixed_clock,
        code="SQL-PUT",
        description="Updated",
        street_address="22 Park St",
        city="Kolkata",
        state="West Bengal",
    )
    with CaptureQueriesContext(connection) as ctx:
        response = admin_client.put(_detail_url(event.id), payload, format="json")
    assert response.status_code == 200
    updates = [q["sql"] for q in ctx if q["sql"].lstrip().upper().startswith("UPDATE")]
    assert len(updates) == 1
    assert "seats_available" not in updates[0]
    for col in ("description", "street_address", "city", "state"):
        assert col in updates[0]

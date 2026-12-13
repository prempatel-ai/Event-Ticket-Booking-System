"""Tests for inline lineup validation, atomic persistence, and API create/PUT semantics."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.events.constants import Category
from apps.events.models import Event, EventPerformer
from apps.events.serializers import EventUpdateSerializer, EventWriteSerializer
from apps.events.services import get_event_service
from tests.factories import make_event, make_performer


def _event_payload(fixed_clock, **overrides) -> dict:
    """Build a valid event payload for serializer/API tests."""
    payload = {
        "code": "LINE-100",
        "name": "Lineup Showcase",
        "venue": "Main Hall",
        "category": Category.CONCERT,
        "starts_at": (fixed_clock.now() + timedelta(days=10)).isoformat().replace("+00:00", "Z"),
        "ticket_price": "499.00",
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


def _service_data(**overrides) -> dict:
    """Build valid event attributes for EventService."""
    data = {
        "name": "Service Showcase",
        "venue": "Service Hall",
        "category": Category.CONCERT,
        "starts_at": datetime(2027, 5, 1, 18, 0, tzinfo=UTC),
        "ticket_price": Decimal("250.00"),
        "seats_available": 50,
    }
    data.update(overrides)
    return data


@pytest.mark.django_db
def test_lineup_serializer_valid_array_normalizes_items(fixed_clock) -> None:
    """Valid lineup items are trimmed, roles normalized, and unknown keys ignored."""
    serializer = EventWriteSerializer(
        data=_event_payload(
            fixed_clock,
            lineup=[
                {
                    "name": "  Aria Stone  ",
                    "role": "Headliner",
                    "description": "  Indie synth set.  ",
                    "extra": "ignored",
                },
                {"name": "DJ Pulse", "role": "opening_act"},
            ],
        )
    )
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["lineup"] == [
        {"name": "Aria Stone", "role": "headliner", "short_description": "Indie synth set."},
        {"name": "DJ Pulse", "role": "opening_act", "short_description": ""},
    ]


@pytest.mark.django_db
def test_lineup_serializer_rejects_more_than_12_members(fixed_clock) -> None:
    """Lineup arrays exceeding 12 members fail validation."""
    items = [{"name": f"Artist {i}"} for i in range(13)]
    serializer = EventWriteSerializer(data=_event_payload(fixed_clock, lineup=items))
    assert not serializer.is_valid()
    assert "lineup" in serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("bad_name", ["", "   ", None, 123])
def test_lineup_serializer_requires_non_blank_string_name(fixed_clock, bad_name) -> None:
    """Lineup member name is required and must be a non-blank string."""
    serializer = EventWriteSerializer(
        data=_event_payload(fixed_clock, lineup=[{"name": bad_name, "role": "host"}])
    )
    assert not serializer.is_valid()
    assert "lineup" in serializer.errors


@pytest.mark.django_db
def test_lineup_serializer_enforces_role_and_description_limits(fixed_clock) -> None:
    """Invalid role choices or descriptions over 160 chars fail validation."""
    bad_role = EventWriteSerializer(
        data=_event_payload(fixed_clock, lineup=[{"name": "Ada", "role": "unknown_role"}])
    )
    assert not bad_role.is_valid()

    long_desc = EventWriteSerializer(
        data=_event_payload(fixed_clock, lineup=[{"name": "Ada", "description": "x" * 161}])
    )
    assert not long_desc.is_valid()


@pytest.mark.django_db
@pytest.mark.parametrize("bad_lineup", ["not-a-list", 123, {"name": "Ada"}, None])
def test_lineup_serializer_rejects_non_list_and_null(fixed_clock, bad_lineup) -> None:
    """Non-list and null lineup values are rejected."""
    serializer = EventWriteSerializer(data=_event_payload(fixed_clock, lineup=bad_lineup))
    assert not serializer.is_valid()
    assert "lineup" in serializer.errors


@pytest.mark.django_db
@pytest.mark.parametrize("bad_item", ["Ada", 42, [], None])
def test_lineup_serializer_rejects_non_object_items(fixed_clock, bad_item) -> None:
    """Non-dict items inside the lineup list are rejected."""
    serializer = EventWriteSerializer(data=_event_payload(fixed_clock, lineup=[bad_item]))
    assert not serializer.is_valid()
    assert "lineup" in serializer.errors


@pytest.mark.django_db
def test_lineup_serializer_rejects_nul_and_surrogates(fixed_clock) -> None:
    """NUL bytes and lone UTF-16 surrogates in lineup text fields fail validation."""
    nul = EventWriteSerializer(data=_event_payload(fixed_clock, lineup=[{"name": "Bad\x00Name"}]))
    surr = EventWriteSerializer(data=_event_payload(fixed_clock, lineup=[{"name": "Bad\ud800"}]))
    assert not nul.is_valid()
    assert not surr.is_valid()


@pytest.mark.django_db
def test_create_with_lineup_persists_in_order() -> None:
    """EventService.create stores provided lineup members in exact array order."""
    event = get_event_service().create(
        _service_data(
            code="SVC-LINE-1",
            lineup=[
                {"name": "First", "role": "host", "short_description": "Welcome"},
                {"name": "Second", "role": "headliner", "short_description": "Main act"},
            ],
        )
    )
    saved = list(event.lineup.order_by("sort_order").values_list("name", "sort_order"))
    assert saved == [("First", 0), ("Second", 1)]


@pytest.mark.django_db
def test_update_with_lineup_replaces_and_empty_clears() -> None:
    """EventService.update replaces lineup when provided and clears when empty array."""
    event = make_event(code="SVC-UPD-1")
    make_performer(event=event, name="Original", sort_order=0)

    update_data = _service_data(
        code="SVC-UPD-1",
        lineup=[{"name": "Replacement", "role": "speaker", "short_description": "Keynote"}],
    )
    update_data.pop("seats_available")
    get_event_service().update(event.id, update_data)
    assert list(event.lineup.values_list("name", "sort_order")) == [("Replacement", 0)]

    clear_data = {**update_data, "lineup": []}
    get_event_service().update(event.id, clear_data)
    assert event.lineup.count() == 0


@pytest.mark.django_db
def test_update_without_lineup_keeps_existing() -> None:
    """EventService.update leaves existing lineup rows untouched when lineup is omitted."""
    event = make_event(code="SVC-KEEP-1")
    make_performer(event=event, name="Kept Artist", sort_order=0)

    update_data = _service_data(code="SVC-KEEP-1")
    update_data.pop("seats_available")
    get_event_service().update(event.id, update_data)
    assert list(event.lineup.values_list("name", flat=True)) == ["Kept Artist"]


@pytest.mark.django_db
def test_failed_event_write_rolls_back_lineup_changes(monkeypatch) -> None:
    """A database failure during update rolls back any lineup replacement."""
    event = make_event(code="SVC-RB-1")
    make_performer(event=event, name="Safe Artist", sort_order=0)

    def boom(*_args, **_kwargs):
        raise RuntimeError("forced failure")

    monkeypatch.setattr(Event, "save", boom)
    update_data = _service_data(
        code="SVC-RB-1",
        lineup=[{"name": "Uncommitted", "role": "guest", "short_description": ""}],
    )
    update_data.pop("seats_available")
    with pytest.raises(RuntimeError, match="forced failure"):
        get_event_service().update(event.id, update_data)
    assert list(EventPerformer.objects.filter(event=event).values_list("name", flat=True)) == [
        "Safe Artist"
    ]


@pytest.mark.django_db
def test_update_statement_still_excludes_seats_available() -> None:
    """EventService.update SQL UPDATE never writes seats_available when replacing lineup."""
    event = make_event(code="SVC-NOSEAT")
    update_data = _service_data(
        code="SVC-NOSEAT",
        lineup=[{"name": "One", "role": "performer", "short_description": ""}],
    )
    update_data.pop("seats_available")
    with CaptureQueriesContext(connection) as ctx:
        get_event_service().update(event.id, update_data)

    event_updates = [
        q["sql"]
        for q in ctx
        if q["sql"].lstrip().upper().startswith("UPDATE") and "events_event" in q["sql"]
    ]
    assert len(event_updates) == 1
    assert "seats_available" not in event_updates[0]


@pytest.mark.django_db
def test_post_and_put_api_with_lineup_and_indexed_errors(
    admin_client, auth_client, fixed_clock
) -> None:
    """POST/PUT manage inline lineup, omit preserves it, non-admin gets 403, errors indexed."""
    create_res = admin_client.post(
        "/api/events",
        _event_payload(
            fixed_clock,
            code="API-LINE-1",
            lineup=[
                {"name": "Opening", "role": "opening_act", "description": "Warmup"},
                {"name": "Headliner", "role": "headliner", "description": "Main"},
            ],
        ),
        format="json",
    )
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]
    assert [m["name"] for m in create_res.json()["lineup"]] == ["Opening", "Headliner"]

    put_keep_payload = _event_payload(fixed_clock, code="API-LINE-1", name="Renamed")
    put_keep_payload.pop("seats_available")
    keep_res = admin_client.put(f"/api/events/{event_id}", put_keep_payload, format="json")
    assert keep_res.status_code == 200
    assert [m["name"] for m in keep_res.json()["lineup"]] == ["Opening", "Headliner"]

    put_replace_res = admin_client.put(
        f"/api/events/{event_id}",
        {**put_keep_payload, "lineup": [{"name": "Solo Act", "role": "performer"}]},
        format="json",
    )
    assert put_replace_res.status_code == 200
    assert [m["name"] for m in put_replace_res.json()["lineup"]] == ["Solo Act"]

    non_admin = auth_client.put(f"/api/events/{event_id}", put_keep_payload, format="json")
    assert non_admin.status_code == 403

    bad_res = admin_client.put(
        f"/api/events/{event_id}",
        {**put_keep_payload, "lineup": [{"name": "   "}]},
        format="json",
    )
    assert bad_res.status_code == 400
    err = bad_res.json()["error"]
    assert err["code"] == "validation_error"
    assert "lineup.0.name" in err["fields"]
    assert EventUpdateSerializer is not None

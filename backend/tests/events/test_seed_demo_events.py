"""Tests for the idempotent seed_demo_events management command and demo dataset (CR-02)."""

from datetime import UTC, datetime
from decimal import Decimal
from io import StringIO

import pytest
from django.core.management import call_command

from apps.events.constants import Category
from apps.events.models import Event
from apps.events.rules import has_started, normalize_code
from apps.events.serializers import EventWriteSerializer

EXPECTED_CODES = {
    "DEMO-CON-001",
    "DEMO-CON-002",
    "DEMO-CON-003",
    "DEMO-CNF-001",
    "DEMO-CNF-002",
    "DEMO-CNF-003",
    "DEMO-SPT-001",
    "DEMO-SPT-002",
    "DEMO-SPT-003",
    "DEMO-THR-001",
    "DEMO-THR-002",
    "DEMO-THR-003",
    "DEMO-CMD-001",
    "DEMO-CMD-002",
    "DEMO-CMD-003",
    "DEMO-MOV-001",
    "DEMO-MOV-002",
    "DEMO-MOV-003",
}

ALLOWED_CITY_STATE_PAIRS = {
    ("Pune", "Maharashtra"),
    ("Mumbai", "Maharashtra"),
    ("Delhi", "Delhi"),
    ("Kolkata", "West Bengal"),
    ("Bengaluru", "Karnataka"),
    ("Ahmedabad", "Gujarat"),
    ("Chennai", "Tamil Nadu"),
    ("Hyderabad", "Telangana"),
}


def _run_seed() -> str:
    """Invoke seed_demo_events capturing stdout."""
    out = StringIO()
    call_command("seed_demo_events", stdout=out)
    return out.getvalue()


@pytest.mark.django_db
def test_creates_eighteen_events_with_the_expected_codes(fixed_clock) -> None:
    """Running seed_demo_events creates the exact 18 documented events."""
    _run_seed()
    assert Event.objects.count() == 18
    assert set(Event.objects.values_list("code", flat=True)) == EXPECTED_CODES


@pytest.mark.django_db
def test_three_events_per_category_across_six_categories(fixed_clock) -> None:
    """Each of the six categories receives exactly three demo events."""
    _run_seed()
    assert len(Category.values) == 6
    for category in Category.values:
        assert Event.objects.filter(category=category).count() == 3


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("code", "expected_starts_at"),
    [
        ("DEMO-CON-001", datetime(2027, 1, 29, 19, 30, 0, tzinfo=UTC)),
        ("DEMO-CNF-001", datetime(2027, 3, 1, 9, 0, 0, tzinfo=UTC)),
        ("DEMO-SPT-002", datetime(2027, 1, 27, 17, 0, 0, tzinfo=UTC)),
        ("DEMO-THR-003", datetime(2027, 1, 13, 18, 0, 0, tzinfo=UTC)),
        ("DEMO-CMD-001", datetime(2027, 2, 4, 14, 30, 0, tzinfo=UTC)),
    ],
)
def test_starts_at_is_computed_from_injected_clock_in_utc(
    fixed_clock, code: str, expected_starts_at: datetime
) -> None:
    """Each event's starts_at is computed relative to fixed_clock.now() in UTC."""
    _run_seed()
    event = Event.objects.get(code=code)
    assert event.starts_at == expected_starts_at
    assert event.starts_at.tzinfo is not None


@pytest.mark.django_db
def test_seventeen_events_are_upcoming_and_one_started(fixed_clock) -> None:
    """Seventeen events start strictly after clock.now() and DEMO-THR-003 started 2 days ago."""
    _run_seed()
    now = fixed_clock.now()
    started = [event for event in Event.objects.all() if has_started(event.starts_at, now)]
    assert [event.code for event in started] == ["DEMO-THR-003"]
    assert (now.date() - started[0].starts_at.date()).days == 2
    assert Event.objects.filter(starts_at__gt=now).count() == 17


@pytest.mark.django_db
def test_special_cases_still_present(fixed_clock) -> None:
    """Dataset includes one sold-out, one low-seats (<= 10), and one free event."""
    _run_seed()
    sold_out = list(Event.objects.filter(seats_available=0).values_list("code", flat=True))
    low_seats = list(
        Event.objects.filter(seats_available__gt=0, seats_available__lte=10).values_list(
            "code", flat=True
        )
    )
    free = list(Event.objects.filter(ticket_price=Decimal("0.00")).values_list("code", flat=True))
    assert sold_out == ["DEMO-CON-003"]
    assert low_seats == ["DEMO-SPT-002"]
    assert free == ["DEMO-CNF-003"]


@pytest.mark.django_db
def test_every_demo_event_has_description_address_city_and_state(fixed_clock) -> None:
    """Every seeded demo event has non-empty description, street_address, city, and state."""
    _run_seed()
    for event in Event.objects.all():
        assert event.description.strip() != "", event.code
        assert event.street_address.strip() != "", event.code
        assert event.city.strip() != "", event.code
        assert event.state.strip() != "", event.code


@pytest.mark.django_db
def test_description_length_between_40_and_300_characters(fixed_clock) -> None:
    """Every demo event description is between 40 and 300 characters long."""
    _run_seed()
    for event in Event.objects.all():
        assert 40 <= len(event.description) <= 300, f"{event.code}: {len(event.description)}"


@pytest.mark.django_db
def test_city_and_state_pairs_come_from_the_allowed_set(fixed_clock) -> None:
    """Every demo event uses an allowed Indian city and state pair."""
    _run_seed()
    for event in Event.objects.all():
        assert (event.city, event.state) in ALLOWED_CITY_STATE_PAIRS, event.code


@pytest.mark.django_db
def test_comedy_events_match_the_table(fixed_clock) -> None:
    """The three comedy demo events match the CR-02 specification table."""
    _run_seed()
    expected = {
        "DEMO-CMD-001": (
            "Laugh Riot Live",
            "Comedy Cellar Hall",
            "12 MG Road",
            "Pune",
            "Maharashtra",
            Decimal("899.00"),
            250,
        ),
        "DEMO-CMD-002": (
            "Stand-Up Saturdays",
            "The Laugh Loft",
            "45 Indiranagar Main Road",
            "Bengaluru",
            "Karnataka",
            Decimal("599.00"),
            120,
        ),
        "DEMO-CMD-003": (
            "Roast Night Open Mic",
            "Riverfront Studio",
            "8 Ashram Road",
            "Ahmedabad",
            "Gujarat",
            Decimal("399.00"),
            90,
        ),
    }
    for code, values in expected.items():
        event = Event.objects.get(code=code)
        assert event.category == Category.COMEDY
        assert (
            event.name,
            event.venue,
            event.street_address,
            event.city,
            event.state,
            event.ticket_price,
            event.seats_available,
        ) == values


@pytest.mark.django_db
def test_no_placeholder_text_in_new_fields(fixed_clock) -> None:
    """Seeded event copy contains realistic text without placeholder words."""
    _run_seed()
    forbidden = ("lorem", "test", "example", "foo", "bar", "todo", "tbd")
    for event in Event.objects.all():
        combined = (
            f"{event.name} {event.venue} {event.description} "
            f"{event.street_address} {event.city} {event.state}"
        ).lower()
        for word in forbidden:
            assert word not in combined, f"Found {word!r} in {event.code}: {combined}"


@pytest.mark.django_db
def test_second_run_creates_nothing_and_existing_events_are_never_modified(fixed_clock) -> None:
    """Second invocation skips all 18 events and never overwrites modified rows."""
    _run_seed()
    Event.objects.filter(code="DEMO-CON-001").update(
        seats_available=42,
        ticket_price=Decimal("99.99"),
    )
    output = _run_seed()
    assert Event.objects.count() == 18
    assert "created 0, skipped 18" in output
    refreshed = Event.objects.get(code="DEMO-CON-001")
    assert refreshed.seats_available == 42
    assert refreshed.ticket_price == Decimal("99.99")


@pytest.mark.django_db
def test_partial_existing_state_creates_only_missing_events(fixed_clock) -> None:
    """Deleting three seeded events and re-running restores only those three."""
    _run_seed()
    Event.objects.filter(code__in=["DEMO-CON-001", "DEMO-SPT-002", "DEMO-THR-003"]).delete()
    assert Event.objects.count() == 15

    output = _run_seed()
    assert Event.objects.count() == 18
    assert "created 3, skipped 15" in output


@pytest.mark.django_db
def test_summary_message_matches_counts(fixed_clock) -> None:
    """Initial run outputs created 18, skipped 0 summary message."""
    output = _run_seed()
    assert output.strip() == "Demo events: created 18, skipped 0"


@pytest.mark.django_db
def test_codes_are_normalized_and_unique(fixed_clock) -> None:
    """Every seeded code equals its normalized upper-trimmed form."""
    _run_seed()
    codes = list(Event.objects.values_list("code", flat=True))
    assert all(code == normalize_code(code) for code in codes)
    assert len(codes) == len(set(codes))


@pytest.mark.django_db
def test_every_demo_event_still_passes_event_write_serializer_validation(fixed_clock) -> None:
    """Every seeded event satisfies EventWriteSerializer API validation rules."""
    _run_seed()
    events = list(Event.objects.all())
    Event.objects.all().delete()
    for event in events:
        payload = {
            "code": event.code,
            "name": event.name,
            "description": event.description,
            "venue": event.venue,
            "street_address": event.street_address,
            "city": event.city,
            "state": event.state,
            "category": event.category,
            "starts_at": event.starts_at.isoformat().replace("+00:00", "Z"),
            "ticket_price": str(event.ticket_price),
            "seats_available": event.seats_available,
        }
        serializer = EventWriteSerializer(data=payload)
        assert serializer.is_valid(), f"{event.code}: {serializer.errors}"


@pytest.mark.django_db
def test_public_api_returns_17_upcoming_and_18_with_include_past(api_client, fixed_clock) -> None:
    """Anonymous GET /api/events exposes 17 upcoming or 18 with include_past=true."""
    _run_seed()

    upcoming_res = api_client.get("/api/events")
    assert upcoming_res.status_code == 200
    assert len(upcoming_res.json()) == 17

    all_res = api_client.get("/api/events?include_past=true")
    assert all_res.status_code == 200
    items = all_res.json()
    assert len(items) == 18
    by_code = {item["code"]: item for item in items}
    assert by_code["DEMO-CON-003"]["is_sold_out"] is True
    assert by_code["DEMO-THR-003"]["has_started"] is True


@pytest.mark.django_db
def test_bookings_work_on_demo_events(auth_client, fixed_clock) -> None:
    """Authenticated users can book the 6 remaining seats of DEMO-SPT-002 until sold out."""
    _run_seed()
    low_event = Event.objects.get(code="DEMO-SPT-002")
    assert low_event.seats_available == 6

    book_res = auth_client.post(f"/api/events/{low_event.id}/book", {"tickets": 6}, format="json")
    assert book_res.status_code == 201

    all_res = auth_client.get("/api/events?include_past=true")
    by_code = {item["code"]: item for item in all_res.json()}
    assert by_code["DEMO-SPT-002"]["seats_available"] == 0
    assert by_code["DEMO-SPT-002"]["is_sold_out"] is True


@pytest.mark.django_db
def test_seed_demo_events_creates_lineup_for_at_least_six_events(fixed_clock) -> None:
    """At least 6 seeded demo events include non-empty ordered lineup performers."""
    _run_seed()
    events_with_lineup = [event for event in Event.objects.all() if event.lineup.count() >= 1]
    assert len(events_with_lineup) >= 6
    for event in events_with_lineup:
        orders = list(event.lineup.order_by("sort_order").values_list("sort_order", flat=True))
        assert orders == list(range(len(orders)))


@pytest.mark.django_db
def test_seed_demo_events_does_not_overwrite_or_duplicate_lineup_on_rerun(fixed_clock) -> None:
    """Re-running seed_demo_events preserves existing lineup and adds no duplicates."""
    _run_seed()
    first_event = Event.objects.get(code="DEMO-CON-001")
    initial_names = list(first_event.lineup.order_by("sort_order").values_list("name", flat=True))
    assert len(initial_names) >= 1

    first_event.lineup.all().delete()
    _run_seed()
    assert first_event.lineup.count() == 0

"""Tests for the idempotent seed_demo_events management command and demo dataset (T8.2)."""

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
}


def _run_seed() -> str:
    """Invoke seed_demo_events capturing stdout."""
    out = StringIO()
    call_command("seed_demo_events", stdout=out)
    return out.getvalue()


@pytest.mark.django_db
def test_creates_twelve_events_with_the_expected_codes(fixed_clock) -> None:
    """Running seed_demo_events creates the exact 12 documented events."""
    _run_seed()
    assert Event.objects.count() == 12
    assert set(Event.objects.values_list("code", flat=True)) == EXPECTED_CODES


@pytest.mark.django_db
def test_three_events_per_category(fixed_clock) -> None:
    """Each of the four categories receives exactly three demo events."""
    _run_seed()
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
def test_exactly_one_started_event_and_it_started_two_days_ago(fixed_clock) -> None:
    """Only DEMO-THR-003 is started relative to fixed_clock.now()."""
    _run_seed()
    now = fixed_clock.now()
    started = [event for event in Event.objects.all() if has_started(event.starts_at, now)]
    assert [event.code for event in started] == ["DEMO-THR-003"]
    assert (now.date() - started[0].starts_at.date()).days == 2


@pytest.mark.django_db
def test_eleven_events_are_upcoming_and_start_after_now(fixed_clock) -> None:
    """Eleven of the twelve seeded events start strictly after clock.now()."""
    _run_seed()
    upcoming = Event.objects.filter(starts_at__gt=fixed_clock.now())
    assert upcoming.count() == 11


@pytest.mark.django_db
def test_one_sold_out_one_low_seats_and_one_free_event(fixed_clock) -> None:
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
def test_second_run_creates_nothing_and_reports_all_skipped(fixed_clock) -> None:
    """Second invocation skips all 12 events cleanly."""
    _run_seed()
    output = _run_seed()
    assert Event.objects.count() == 12
    assert "created 0, skipped 12" in output


@pytest.mark.django_db
def test_existing_events_are_never_modified(fixed_clock) -> None:
    """Modifying seats or price of an existing demo event survives subsequent runs."""
    _run_seed()
    Event.objects.filter(code="DEMO-CON-001").update(
        seats_available=42,
        ticket_price=Decimal("99.99"),
    )
    _run_seed()
    refreshed = Event.objects.get(code="DEMO-CON-001")
    assert refreshed.seats_available == 42
    assert refreshed.ticket_price == Decimal("99.99")


@pytest.mark.django_db
def test_partial_existing_state_creates_only_missing_events(fixed_clock) -> None:
    """Deleting three seeded events and re-running restores only those three."""
    _run_seed()
    Event.objects.filter(code__in=["DEMO-CON-001", "DEMO-SPT-002", "DEMO-THR-003"]).delete()
    assert Event.objects.count() == 9

    output = _run_seed()
    assert Event.objects.count() == 12
    assert "created 3, skipped 9" in output


@pytest.mark.django_db
def test_summary_message_matches_counts(fixed_clock) -> None:
    """Initial run outputs created 12, skipped 0 summary message."""
    output = _run_seed()
    assert output.strip() == "Demo events: created 12, skipped 0"


@pytest.mark.django_db
def test_codes_are_normalized_and_unique(fixed_clock) -> None:
    """Every seeded code equals its normalized upper-trimmed form."""
    _run_seed()
    codes = list(Event.objects.values_list("code", flat=True))
    assert all(code == normalize_code(code) for code in codes)
    assert len(codes) == len(set(codes))


@pytest.mark.django_db
def test_every_demo_event_passes_event_write_serializer_validation(fixed_clock) -> None:
    """Every seeded event satisfies EventWriteSerializer API validation rules."""
    _run_seed()
    events = list(Event.objects.all())
    Event.objects.all().delete()
    for event in events:
        payload = {
            "code": event.code,
            "name": event.name,
            "venue": event.venue,
            "category": event.category,
            "starts_at": event.starts_at.isoformat().replace("+00:00", "Z"),
            "ticket_price": str(event.ticket_price),
            "seats_available": event.seats_available,
        }
        serializer = EventWriteSerializer(data=payload)
        assert serializer.is_valid(), f"{event.code}: {serializer.errors}"


@pytest.mark.django_db
def test_demo_data_has_no_placeholder_text(fixed_clock) -> None:
    """Seeded event names and venues contain realistic copy without placeholder words."""
    _run_seed()
    forbidden = ("lorem", "test", "example", "foo", "bar")
    for event in Event.objects.all():
        combined = f"{event.name} {event.venue}".lower()
        for word in forbidden:
            assert word not in combined, f"Found {word!r} in {event.code}: {combined}"


@pytest.mark.django_db
def test_demo_events_visible_through_public_api(api_client, fixed_clock) -> None:
    """Anonymous GET /api/events exposes 11 upcoming or 12 with include_past=true."""
    _run_seed()

    upcoming_res = api_client.get("/api/events")
    assert upcoming_res.status_code == 200
    assert len(upcoming_res.json()) == 11

    all_res = api_client.get("/api/events?include_past=true")
    assert all_res.status_code == 200
    items = all_res.json()
    assert len(items) == 12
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

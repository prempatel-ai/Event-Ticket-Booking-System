"""Tests for EventSerializer read representation and clock-driven computed fields."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest

from apps.events.constants import Category
from apps.events.serializers import EventSerializer
from tests.factories import make_event


@pytest.mark.django_db
def test_serializer_output_has_exact_field_list_and_order(fixed_clock) -> None:
    """EventSerializer emits the exact api.md fields in the documented order."""
    event = make_event(
        code="ROCK-2027",
        name="Rock Night",
        description="Live rock show.",
        venue="City Arena",
        street_address="12 MG Road",
        city="Pune",
        state="Maharashtra",
        category=Category.CONCERT,
        starts_at=datetime(2027, 3, 1, 18, 30, tzinfo=UTC),
        ticket_price=Decimal("49.99"),
        seats_available=120,
    )
    data = EventSerializer(event).data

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
    ]


@pytest.mark.django_db
def test_serializer_returns_new_text_fields(fixed_clock) -> None:
    """EventSerializer returns description, street_address, city, and state values."""
    event = make_event(
        code="TXT-READ",
        description="Line 1\nLine 2",
        street_address="45 Indiranagar Main Road",
        city="Bengaluru",
        state="Karnataka",
    )
    data = EventSerializer(event).data
    assert data["description"] == "Line 1\nLine 2"
    assert data["street_address"] == "45 Indiranagar Main Road"
    assert data["city"] == "Bengaluru"
    assert data["state"] == "Karnataka"


@pytest.mark.django_db
def test_serializer_ticket_price_is_string_with_two_decimals() -> None:
    """ticket_price serializes as a 2-decimal string such as '25.00' and '0.00'."""
    paid = make_event(ticket_price=Decimal("25"))
    free = make_event(ticket_price=Decimal("0"))

    assert EventSerializer(paid).data["ticket_price"] == "25.00"
    assert EventSerializer(free).data["ticket_price"] == "0.00"


@pytest.mark.django_db
def test_serializer_starts_at_is_utc_with_z_suffix() -> None:
    """starts_at serializes in UTC ISO 8601 format ending with Z."""
    event = make_event(starts_at=datetime(2027, 3, 1, 18, 30, tzinfo=UTC))
    assert EventSerializer(event).data["starts_at"] == "2027-03-01T18:30:00Z"


@pytest.mark.django_db
def test_serializer_has_started_uses_injected_clock(fixed_clock) -> None:
    """has_started reads get_clock().now() at serialization time."""
    event = make_event(starts_at=fixed_clock.now() + timedelta(minutes=30))

    assert EventSerializer(event).data["has_started"] is False

    fixed_clock.advance(timedelta(minutes=30))
    assert EventSerializer(event).data["has_started"] is True

    fixed_clock.advance(timedelta(seconds=1))
    assert EventSerializer(event).data["has_started"] is True


@pytest.mark.django_db
def test_serializer_is_sold_out_reflects_seats() -> None:
    """is_sold_out is True when seats_available is 0 and False when positive."""
    sold_out = make_event(seats_available=0)
    available = make_event(seats_available=1)

    assert EventSerializer(sold_out).data["is_sold_out"] is True
    assert EventSerializer(available).data["is_sold_out"] is False


@pytest.mark.django_db
def test_serializer_serializes_many_events(fixed_clock) -> None:
    """EventSerializer(many=True) serializes multiple events consistently."""
    e1 = make_event(code="EVT-A")
    e2 = make_event(code="EVT-B", seats_available=0)

    data = EventSerializer([e1, e2], many=True).data

    assert len(data) == 2
    assert data[0]["code"] == "EVT-A"
    assert data[0]["is_sold_out"] is False
    assert data[1]["code"] == "EVT-B"
    assert data[1]["is_sold_out"] is True

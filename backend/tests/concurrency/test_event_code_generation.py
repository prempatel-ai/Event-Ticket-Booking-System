"""Concurrency tests proving race-safe event code auto-generation on PostgreSQL."""

from datetime import UTC, datetime
from decimal import Decimal

import pytest

from apps.events.constants import Category
from apps.events.models import Event
from apps.events.rules import CODE_SUFFIX_ALPHABET
from apps.events.services import EventService
from tests.concurrency.helpers import assert_no_unexpected, run_in_parallel


def _event_payload(name: str = "Rock Night") -> dict:
    """Build valid EventService.create payload without code."""
    return {
        "name": name,
        "venue": "City Arena",
        "category": Category.CONCERT,
        "starts_at": datetime(2027, 9, 1, 19, 0, tzinfo=UTC),
        "ticket_price": Decimal("499.00"),
        "seats_available": 100,
    }


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_creates_with_colliding_first_suffix_all_succeed_with_unique_codes() -> None:
    """10 threads colliding on AAAA first suffix all succeed with unique codes."""

    def _create_with_collision(index: int) -> Event:
        fallback = CODE_SUFFIX_ALPHABET[10 + index] * 4
        suffixes = iter(["AAAA", fallback])
        service = EventService(suffix_factory=lambda: next(suffixes))
        return service.create(_event_payload(name="Rock Night"))

    outcomes = run_in_parallel([lambda idx=i: _create_with_collision(idx) for i in range(10)])
    assert_no_unexpected(outcomes)
    assert all(o.ok for o in outcomes)

    codes = [o.value.code for o in outcomes]
    assert len(set(codes)) == 10
    assert sum(1 for code in codes if code == "RN-AAAA") == 1
    assert Event.objects.count() == 10


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_parallel_creates_with_default_random_suffixes_produce_unique_codes() -> None:
    """30 parallel creates for the same event name succeed with 30 unique codes."""
    service = EventService()
    outcomes = run_in_parallel(
        [lambda: service.create(_event_payload(name="Laugh Riot Live")) for _ in range(30)]
    )
    assert_no_unexpected(outcomes)
    assert all(o.ok for o in outcomes)

    codes = [o.value.code for o in outcomes]
    assert len(set(codes)) == 30
    assert all(code.startswith("LR-") for code in codes)
    assert Event.objects.count() == 30

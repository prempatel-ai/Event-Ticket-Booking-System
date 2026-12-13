"""Concurrency test for simultaneous PUT lineup replacements on a single event."""

from datetime import UTC, datetime
from decimal import Decimal

import pytest

from apps.events.constants import Category
from apps.events.models import EventPerformer
from apps.events.services import get_event_service
from tests.concurrency.helpers import assert_no_unexpected, run_in_parallel
from tests.factories import make_event


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_lineup_replacements_never_leave_duplicate_positions(fixed_clock) -> None:
    """10 parallel PUT lineup replacements serialize cleanly with contiguous sort_order."""
    event = make_event(code="CONC-LINEUP")
    expected_sets = [
        [
            {"name": f"Batch-{idx}-A", "role": "host", "short_description": ""},
            {"name": f"Batch-{idx}-B", "role": "headliner", "short_description": ""},
        ]
        for idx in range(10)
    ]

    def _replace(idx: int):
        return get_event_service().update(
            event.id,
            {
                "code": "CONC-LINEUP",
                "name": f"Event {idx}",
                "venue": "Hall",
                "category": Category.CONCERT,
                "starts_at": datetime(2027, 6, 1, 18, 0, tzinfo=UTC),
                "ticket_price": Decimal("100.00"),
                "lineup": expected_sets[idx],
            },
        )

    outcomes = run_in_parallel([lambda i=idx: _replace(i) for idx in range(10)])
    assert_no_unexpected(outcomes)
    assert all(o.ok for o in outcomes)

    final_rows = list(
        EventPerformer.objects.filter(event_id=event.id)
        .order_by("sort_order", "id")
        .values_list("name", "sort_order")
    )
    assert [pos for _, pos in final_rows] == [0, 1]
    assert [name for name, _ in final_rows] in [
        [item["name"] for item in batch] for batch in expected_sets
    ]

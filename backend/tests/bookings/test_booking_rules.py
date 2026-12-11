"""Unit tests for pure booking business rules."""

import ast
import inspect
from datetime import UTC, datetime, timedelta

from apps.bookings.rules import can_cancel

from apps.bookings import rules
from apps.bookings.constants import Status


def test_can_cancel_true_for_confirmed_future_event() -> None:
    """Confirmed bookings on future events can be cancelled."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    starts_at = now + timedelta(hours=2)
    assert can_cancel(Status.CONFIRMED, starts_at, now) is True


def test_can_cancel_false_for_cancelled_booking() -> None:
    """Already cancelled bookings cannot be cancelled even before start time."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    starts_at = now + timedelta(hours=2)
    assert can_cancel(Status.CANCELLED, starts_at, now) is False


def test_can_cancel_false_when_event_started() -> None:
    """Confirmed bookings cannot be cancelled once starts_at is in the past."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    starts_at = now - timedelta(seconds=1)
    assert can_cancel(Status.CONFIRMED, starts_at, now) is False


def test_can_cancel_false_when_event_starts_exactly_now() -> None:
    """Exact start instant (starts_at == now) counts as started so cannot cancel."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    assert can_cancel(Status.CONFIRMED, now, now) is False


def test_can_cancel_true_one_microsecond_before_start() -> None:
    """One microsecond before starts_at is still cancellable."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    starts_at = now + timedelta(microseconds=1)
    assert can_cancel(Status.CONFIRMED, starts_at, now) is True


def test_rules_module_has_no_django_imports() -> None:
    """apps/bookings/rules.py must stay pure Python with no Django or DRF imports."""
    tree = ast.parse(inspect.getsource(rules))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "django" not in imported_roots
    assert "rest_framework" not in imported_roots

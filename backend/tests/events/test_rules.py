"""Tests for pure event domain rules."""

import ast
import inspect
from datetime import UTC, datetime, timedelta

import pytest

from apps.events import rules
from apps.events.rules import has_started, is_sold_out, normalize_code


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        (" abc-1 ", "ABC-1"),
        ("abc", "ABC"),
        ("ABC", "ABC"),
        ("\tx\n", "X"),
        ("café-01", "CAFÉ-01"),
    ],
)
def test_normalize_code_strips_and_uppercases(raw: str, expected: str) -> None:
    """normalize_code trims whitespace and uppercases characters including Unicode."""
    assert normalize_code(raw) == expected


def test_normalize_code_of_whitespace_only_returns_empty_string() -> None:
    """Whitespace-only code normalizes to an empty string."""
    assert normalize_code("   \t\n ") == ""


def test_has_started_false_before_start() -> None:
    """Event has not started when starts_at is strictly after now."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    assert has_started(now + timedelta(seconds=1), now) is False


def test_has_started_true_at_exact_start() -> None:
    """Event counts as started at the exact boundary starts_at == now."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    assert has_started(now, now) is True


def test_has_started_true_after_start() -> None:
    """Event counts as started when starts_at is before now."""
    now = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
    assert has_started(now - timedelta(minutes=5), now) is True


def test_is_sold_out_true_at_zero_false_above_zero() -> None:
    """is_sold_out returns True at 0 seats and False for 1 or more."""
    assert is_sold_out(0) is True
    assert is_sold_out(1) is False
    assert is_sold_out(50) is False


def test_rules_module_has_no_django_imports() -> None:
    """apps/events/rules.py must remain pure Python without Django or DRF imports."""
    tree = ast.parse(inspect.getsource(rules))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])

    assert "django" not in imported_roots
    assert "rest_framework" not in imported_roots

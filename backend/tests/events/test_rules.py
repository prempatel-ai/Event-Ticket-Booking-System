"""Tests for pure event domain rules."""

import ast
import inspect

import pytest

from apps.events import rules
from apps.events.rules import normalize_code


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

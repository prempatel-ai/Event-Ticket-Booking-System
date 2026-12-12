"""Unit tests for pure event code prefix and suffix constants in apps/events/rules.py."""

import ast
import inspect

import pytest

from apps.events import rules
from apps.events.rules import CODE_SUFFIX_ALPHABET, CODE_SUFFIX_LENGTH, code_prefix_from_name


@pytest.mark.parametrize(
    ("name", "expected_prefix"),
    [
        ("Laugh Riot Live", "LR"),
        ("Rock Night", "RN"),
        ("Hamlet Reimagined", "HR"),
        ("Tech Summit", "TS"),
    ],
)
def test_prefix_uses_first_letters_of_first_two_words(name: str, expected_prefix: str) -> None:
    """Multi-word names take the uppercased first character of the first two tokens."""
    assert code_prefix_from_name(name) == expected_prefix


def test_prefix_single_word_uses_first_two_letters() -> None:
    """Single-token names take the first two uppercased alphanumeric characters."""
    assert code_prefix_from_name("Hamlet") == "HA"


def test_prefix_single_character_is_padded_with_x() -> None:
    """Single-character alphanumeric names pad the second character with X."""
    assert code_prefix_from_name("A") == "AX"


def test_prefix_ignores_punctuation_and_extra_spaces() -> None:
    """Punctuation and repeated whitespace are ignored when extracting tokens."""
    assert code_prefix_from_name("  the-big  show!! ") == "TB"


def test_prefix_handles_digits() -> None:
    """Numeric tokens participate in prefix generation."""
    assert code_prefix_from_name("42 Nights") == "4N"


@pytest.mark.parametrize("name", ["संगीतालय", "🎭🎤", "--- !!!", "   "])
def test_prefix_falls_back_to_ev_for_names_without_ascii_alphanumerics(name: str) -> None:
    """Names without ASCII letters or digits fall back to EV."""
    assert code_prefix_from_name(name) == "EV"


def test_prefix_folds_accents() -> None:
    """Diacritics fold to ASCII equivalents via NFKD normalization."""
    assert code_prefix_from_name("Élan Vital") == "EV"


def test_suffix_alphabet_has_no_ambiguous_characters() -> None:
    """Suffix alphabet excludes 0, 1, I, L, and O and sets length 4."""
    assert CODE_SUFFIX_LENGTH == 4
    for ambiguous in ("0", "1", "I", "L", "O"):
        assert ambiguous not in CODE_SUFFIX_ALPHABET
    assert len(CODE_SUFFIX_ALPHABET) == len(set(CODE_SUFFIX_ALPHABET))
    assert CODE_SUFFIX_ALPHABET == "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def test_rules_module_still_has_no_django_imports() -> None:
    """apps/events/rules.py remains pure Python without Django or DRF imports."""
    tree = ast.parse(inspect.getsource(rules))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])

    assert "django" not in imported_roots
    assert "rest_framework" not in imported_roots

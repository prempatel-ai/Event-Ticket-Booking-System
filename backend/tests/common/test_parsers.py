"""Unit tests for StrictJSONParser handling deep nesting and invalid UTF-8/JSON characters."""

import io
import json

import pytest
from rest_framework.exceptions import ParseError

from apps.common.parsers import StrictJSONParser


def _stream(raw: bytes) -> io.BytesIO:
    """Wrap raw bytes as a readable WSGI-like stream for JSONParser.parse."""
    return io.BytesIO(raw)


def test_strict_json_parser_parses_valid_object() -> None:
    """Normal valid JSON objects parse without modification."""
    parser = StrictJSONParser()
    assert parser.parse(_stream(b'{"code": "EVT-1", "count": 3}')) == {
        "code": "EVT-1",
        "count": 3,
    }


@pytest.mark.parametrize("bad_raw", [b"{", b"[1,", b'{"a": 1} trailing'])
def test_strict_json_parser_rejects_malformed_json(bad_raw: bytes) -> None:
    """Malformed JSON syntax raises DRF ParseError."""
    parser = StrictJSONParser()
    with pytest.raises(ParseError):
        parser.parse(_stream(bad_raw))


@pytest.mark.parametrize(
    "deep_raw",
    [
        b"[" * 100_000 + b"]" * 100_000,
        b'{"a":' * 100_000 + b"1" + b"}" * 100_000,
    ],
)
def test_strict_json_parser_rejects_deeply_nested_json(deep_raw: bytes) -> None:
    """100,000-level JSON nesting raises ParseError instead of RecursionError."""
    parser = StrictJSONParser()
    with pytest.raises(ParseError):
        parser.parse(_stream(deep_raw))


@pytest.mark.parametrize(
    "bad_payload",
    [
        b'{"category": "\\ud800"}',
        b'{"nested": [{"text": "ok"}, "bad\\udfff"]}',
        b'{"name": "bad\\u0000text"}',
        b'{"list": ["ok", "\\u0000"]}',
    ],
)
def test_strict_json_parser_rejects_lone_surrogates_and_nul_chars(bad_payload: bytes) -> None:
    """Strings containing lone UTF-16 surrogates or NUL bytes raise ParseError."""
    parser = StrictJSONParser()
    with pytest.raises(ParseError):
        parser.parse(_stream(bad_payload))


def test_strict_json_parser_handles_moderately_deep_valid_json_without_recursion_error() -> None:
    """Valid deep structures up to Python's JSON decode limit parse without recursion overflow."""
    parser = StrictJSONParser()
    nested = {"item": "ok"}
    for _ in range(900):
        nested = {"child": nested}
    raw = json.dumps(nested).encode("utf-8")
    parsed = parser.parse(_stream(raw))
    assert isinstance(parsed, dict)

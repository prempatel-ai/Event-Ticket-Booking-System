"""Strict JSON request parser rejecting excessive nesting, NUL bytes, and lone surrogates."""

from typing import Any

from rest_framework.exceptions import ParseError
from rest_framework.parsers import JSONParser


def _has_forbidden_chars(text: str) -> bool:
    """Return True if text contains NUL or any lone UTF-16 surrogate code point."""
    return "\x00" in text or any(0xD800 <= ord(ch) <= 0xDFFF for ch in text)


def _validate_no_forbidden_chars(root: Any) -> None:
    """Iteratively reject NUL or lone surrogate characters in parsed JSON without recursion."""
    stack: list[Any] = [root]
    while stack:
        item = stack.pop()
        if isinstance(item, str):
            if _has_forbidden_chars(item):
                raise ParseError("Malformed JSON body.")
        elif isinstance(item, dict):
            for key, value in item.items():
                stack.append(key)
                stack.append(value)
        elif isinstance(item, list):
            stack.extend(item)


class StrictJSONParser(JSONParser):
    """JSONParser that converts RecursionError and unsafe characters into ParseError."""

    def parse(
        self,
        stream: Any,
        media_type: str | None = None,
        parser_context: dict[str, Any] | None = None,
    ) -> Any:
        """Parse JSON bytes and reject deep recursion, NUL characters, and lone surrogates."""
        try:
            data = super().parse(stream, media_type=media_type, parser_context=parser_context)
        except RecursionError as exc:
            raise ParseError("Malformed JSON body.") from exc
        _validate_no_forbidden_chars(data)
        return data

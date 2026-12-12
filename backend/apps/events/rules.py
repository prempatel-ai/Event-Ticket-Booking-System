"""Pure domain rules for events with zero framework dependencies."""

import re
import unicodedata
from datetime import datetime

CODE_SUFFIX_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
CODE_SUFFIX_LENGTH = 4
_ASCII_TOKEN_RE = re.compile(r"[A-Za-z0-9]+")


def normalize_code(raw: str) -> str:
    """Trim surrounding whitespace and uppercase an event code."""
    return raw.strip().upper()


def code_prefix_from_name(name: str) -> str:
    """Derive a 2-character ASCII alphanumeric event code prefix from an event name."""
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    tokens = _ASCII_TOKEN_RE.findall(ascii_name)
    if len(tokens) >= 2:
        return f"{tokens[0][0]}{tokens[1][0]}".upper()
    if len(tokens) == 1:
        token = tokens[0].upper()
        return token[:2] if len(token) >= 2 else f"{token}X"
    return "EV"


def has_started(starts_at: datetime, now: datetime) -> bool:
    """Return True when the event start instant has been reached or passed."""
    return starts_at <= now


def is_sold_out(seats_available: int) -> bool:
    """Return True when no seats remain available."""
    return seats_available <= 0


def detect_image_content_type(raw: bytes) -> str | None:
    """Identify supported image MIME type (JPEG, PNG, WebP) from leading magic bytes."""
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None

"""Pure domain rules for events with zero framework dependencies."""


def normalize_code(raw: str) -> str:
    """Trim surrounding whitespace and uppercase an event code."""
    return raw.strip().upper()

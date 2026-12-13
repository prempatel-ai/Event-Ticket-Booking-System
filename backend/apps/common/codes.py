"""Shared short-code generation and savepoint unique-retry helpers."""

import secrets
from collections.abc import Callable

from django.db import IntegrityError, transaction

CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def random_code(prefix: str, length: int = 6, alphabet: str = CODE_ALPHABET) -> str:
    """Return a random code with the given prefix and suffix length."""
    suffix = "".join(secrets.choice(alphabet) for _ in range(length))
    return f"{prefix}{suffix}"


def is_unique_constraint_violation(exc: IntegrityError, constraint_name: str) -> bool:
    """Return True when an IntegrityError originates from the named PostgreSQL constraint."""
    diag = getattr(exc.__cause__, "diag", None)
    return getattr(diag, "constraint_name", None) == constraint_name


def insert_with_unique_retry[T](
    candidate_factory: Callable[[], str],
    insert_fn: Callable[[str], T],
    constraint_name: str,
    max_attempts: int = 10,
    exhausted_message: str = "Could not generate a unique code.",
) -> T:
    """Retry an insert inside a savepoint when a generated code hits a unique constraint."""
    for _ in range(max_attempts):
        candidate = candidate_factory()
        try:
            with transaction.atomic():
                return insert_fn(candidate)
        except IntegrityError as exc:
            if is_unique_constraint_violation(exc, constraint_name):
                continue
            raise
    raise RuntimeError(exhausted_message)

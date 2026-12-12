"""Tests for framework-independent domain exceptions."""

import ast
import inspect

import pytest

from apps.common import exceptions
from apps.common.exceptions import (
    BookingAlreadyCancelled,
    BookingNotFound,
    DomainError,
    DomainValidationError,
    EventAlreadyStarted,
    EventHasBookings,
    EventImageNotFound,
    EventNotFound,
    EventPerformerNotFound,
    InvalidCredentials,
    NotBookingOwner,
    NotEnoughSeats,
)

EXPECTED_EXCEPTIONS = [
    (InvalidCredentials, "invalid_credentials", "Email or password is incorrect."),
    (NotBookingOwner, "permission_denied", "You can only cancel your own bookings."),
    (EventNotFound, "not_found", "Event not found."),
    (EventImageNotFound, "not_found", "Event image not found."),
    (EventPerformerNotFound, "not_found", "Performer not found."),
    (BookingNotFound, "not_found", "Booking not found."),
    (NotEnoughSeats, "not_enough_seats", "Not enough seats available."),
    (EventAlreadyStarted, "event_started", "This event has already started."),
    (BookingAlreadyCancelled, "already_cancelled", "This booking is already cancelled."),
    (EventHasBookings, "event_has_bookings", "This event has bookings and cannot be deleted."),
]


def test_domain_error_has_code_and_message() -> None:
    """DomainError exposes its code, default message, and string representation."""
    err = DomainError()
    assert isinstance(err.code, str)
    assert err.message == err.default_message
    assert str(err) == err.default_message


def test_custom_message_overrides_default() -> None:
    """Passing a custom message overrides default_message on any DomainError."""
    err = NotEnoughSeats("Only 2 seats left.")
    assert err.code == "not_enough_seats"
    assert err.message == "Only 2 seats left."
    assert str(err) == "Only 2 seats left."


@pytest.mark.parametrize(("exc_cls", "expected_code", "expected_message"), EXPECTED_EXCEPTIONS)
def test_each_subclass_has_expected_code_and_default_message(
    exc_cls: type[DomainError],
    expected_code: str,
    expected_message: str,
) -> None:
    """Every domain exception subclass exposes its documented code and default message."""
    err = exc_cls()
    assert err.code == expected_code
    assert err.message == expected_message


@pytest.mark.parametrize(("exc_cls", "_code", "_msg"), EXPECTED_EXCEPTIONS)
def test_all_subclasses_derive_from_domain_error(
    exc_cls: type[DomainError],
    _code: str,
    _msg: str,
) -> None:
    """All domain exceptions inherit from DomainError."""
    assert issubclass(exc_cls, DomainError)


def test_domain_error_module_has_no_framework_imports() -> None:
    """apps/common/exceptions.py must not import Django or DRF."""
    tree = ast.parse(inspect.getsource(exceptions))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])

    assert "django" not in imported_roots
    assert "rest_framework" not in imported_roots


def test_domain_validation_error_defaults() -> None:
    """DomainValidationError defaults to code validation_error, message and empty fields."""
    err = DomainValidationError()
    assert issubclass(DomainValidationError, DomainError)
    assert err.code == "validation_error"
    assert err.message == "Invalid input."
    assert err.fields == {}


def test_domain_validation_error_carries_fields() -> None:
    """DomainValidationError stores field-level messages and custom message."""
    err = DomainValidationError(
        fields={"code": ["An event with this code already exists."]},
        message="Duplicate event.",
    )
    assert err.code == "validation_error"
    assert err.message == "Duplicate event."
    assert err.fields == {"code": ["An event with this code already exists."]}


def test_domain_validation_error_has_no_framework_imports() -> None:
    """DomainValidationError lives in exceptions.py with no Django or DRF imports."""
    tree = ast.parse(inspect.getsource(exceptions))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "django" not in imported_roots
    assert "rest_framework" not in imported_roots

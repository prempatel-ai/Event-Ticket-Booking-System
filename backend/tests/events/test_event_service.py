"""Unit and database tests for EventService."""

import ast
import inspect
from datetime import UTC, datetime
from decimal import Decimal

import pytest
from apps.events.services import EventService, get_event_service
from apps.events.services import event_service as event_service_module
from django.db import IntegrityError

from apps.common.exceptions import DomainValidationError
from apps.events.constants import DUPLICATE_CODE_MESSAGE, Category
from apps.events.models import Event
from tests.factories import make_event


def _valid_event_data(**overrides) -> dict:
    """Build valid event attributes dictionary for EventService.create."""
    payload = {
        "code": " rock-2027 ",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": Category.CONCERT,
        "starts_at": datetime(2027, 4, 1, 19, 0, 0, tzinfo=UTC),
        "ticket_price": Decimal("49.99"),
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_create_persists_event_with_normalized_code() -> None:
    """EventService.create saves an Event and stores normalized code."""
    service = get_event_service()
    assert isinstance(service, EventService)
    event = service.create(_valid_event_data(code="  rock-101 "))
    assert event.id is not None
    assert event.code == "ROCK-101"
    assert Event.objects.get(pk=event.id).code == "ROCK-101"


@pytest.mark.django_db
def test_create_duplicate_code_raises_domain_validation_error_with_code_field() -> None:
    """Duplicate event code IntegrityError is mapped to DomainValidationError."""
    make_event(code="DUP-01")
    service = get_event_service()
    with pytest.raises(DomainValidationError) as exc_info:
        service.create(_valid_event_data(code="DUP-01"))
    assert exc_info.value.fields == {"code": [DUPLICATE_CODE_MESSAGE]}


@pytest.mark.django_db
def test_create_duplicate_differing_by_case_and_spaces_raises_domain_validation_error() -> None:
    """Case/whitespace code variant triggers DomainValidationError on create."""
    make_event(code="CASE-01")
    service = get_event_service()
    with pytest.raises(DomainValidationError) as exc_info:
        service.create(_valid_event_data(code="  case-01 "))
    assert exc_info.value.fields == {"code": [DUPLICATE_CODE_MESSAGE]}


@pytest.mark.django_db
def test_create_reraises_other_integrity_errors() -> None:
    """Constraint violations other than duplicate code re-raise IntegrityError."""
    service = get_event_service()
    with pytest.raises(IntegrityError):
        service.create(_valid_event_data(code="BAD-PRICE", ticket_price=Decimal("-5.00")))


@pytest.mark.django_db
def test_failed_create_leaves_outer_transaction_usable() -> None:
    """A duplicate-code failure uses a savepoint so outer DB queries keep working."""
    make_event(code="OUTER-1")
    service = get_event_service()
    with pytest.raises(DomainValidationError):
        service.create(_valid_event_data(code="OUTER-1"))
    assert Event.objects.filter(code="OUTER-1").count() == 1


def test_event_service_module_has_no_drf_imports() -> None:
    """apps/events/services/event_service.py must not import rest_framework."""
    tree = ast.parse(inspect.getsource(event_service_module))
    imported_roots: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imported_roots.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imported_roots.add(node.module.split(".")[0])
    assert "rest_framework" not in imported_roots

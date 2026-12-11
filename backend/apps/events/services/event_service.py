"""Transactional event service owning event creation, updates, deletion, and seat increments."""

from collections.abc import Mapping
from typing import Any

from django.db import IntegrityError, transaction

from apps.common.exceptions import DomainValidationError
from apps.events.constants import DUPLICATE_CODE_MESSAGE
from apps.events.models import Event

_CODE_UNIQUE_CONSTRAINT = "events_event_code_uniq"


def _map_code_integrity_error(exc: IntegrityError) -> None:
    """Translate unique-code PostgreSQL IntegrityError into DomainValidationError."""
    diag = getattr(exc.__cause__, "diag", None)
    if getattr(diag, "constraint_name", None) == _CODE_UNIQUE_CONSTRAINT:
        raise DomainValidationError({"code": [DUPLICATE_CODE_MESSAGE]}) from exc


class EventService:
    """Application service for mutating Event records."""

    def create(self, data: Mapping[str, Any]) -> Event:
        """Persist a new event and translate duplicate-code DB constraint races."""
        try:
            with transaction.atomic():
                return Event.objects.create(**data)
        except IntegrityError as exc:
            _map_code_integrity_error(exc)
            raise


def get_event_service() -> EventService:
    """Return the EventService instance for views and commands."""
    return EventService()

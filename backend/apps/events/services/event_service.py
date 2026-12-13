"""Transactional event service owning event creation, updates, deletion, and seat increments."""

import secrets
from collections.abc import Callable, Mapping, Sequence
from typing import Any

from django.db import IntegrityError, transaction
from django.db.models import F, ProtectedError

from apps.bookings.models import Booking
from apps.common.exceptions import DomainValidationError, EventHasBookings, EventNotFound
from apps.events.constants import DUPLICATE_CODE_MESSAGE, INT32_MAX, PerformerRole, is_valid_pk
from apps.events.models import Event, EventPerformer
from apps.events.rules import CODE_SUFFIX_ALPHABET, CODE_SUFFIX_LENGTH, code_prefix_from_name

_CODE_UNIQUE_CONSTRAINT = "events_event_code_uniq"
_MAX_CODE_GENERATION_ATTEMPTS = 10
OPTIONAL_TEXT_FIELDS: tuple[str, ...] = (
    "description",
    "street_address",
    "city",
    "state",
)
REQUIRED_UPDATE_FIELDS: tuple[str, ...] = (
    "name",
    "venue",
    "category",
    "starts_at",
    "ticket_price",
)
EDITABLE_FIELDS: tuple[str, ...] = (
    "code",
    *REQUIRED_UPDATE_FIELDS,
    *OPTIONAL_TEXT_FIELDS,
)


def _is_code_unique_violation(exc: IntegrityError) -> bool:
    """Return True when an IntegrityError originates from the event code unique constraint."""
    diag = getattr(exc.__cause__, "diag", None)
    return getattr(diag, "constraint_name", None) == _CODE_UNIQUE_CONSTRAINT


def _map_code_integrity_error(exc: IntegrityError) -> None:
    """Translate unique-code PostgreSQL IntegrityError into DomainValidationError."""
    if _is_code_unique_violation(exc):
        raise DomainValidationError({"code": [DUPLICATE_CODE_MESSAGE]}) from exc


def _default_suffix() -> str:
    """Return a cryptographically random 4-character suffix from CODE_SUFFIX_ALPHABET."""
    return "".join(secrets.choice(CODE_SUFFIX_ALPHABET) for _ in range(CODE_SUFFIX_LENGTH))


def _run_with_code_error_mapping[T](operation: Callable[[], T]) -> T:
    """Run a DB write inside a savepoint and translate code uniqueness errors."""
    try:
        with transaction.atomic():
            return operation()
    except IntegrityError as exc:
        _map_code_integrity_error(exc)
        raise


class EventService:
    """Application service for mutating Event records."""

    def __init__(self, suffix_factory: Callable[[], str] | None = None) -> None:
        """Initialize the service with an optional injectable code-suffix generator."""
        self._suffix_factory = suffix_factory if suffix_factory is not None else _default_suffix

    def _create_with_generated_code(self, data: Mapping[str, Any]) -> Event:
        """Insert a new event using DB-arbitrated suffix retries on code collisions."""
        prefix = code_prefix_from_name(data["name"])
        for _ in range(_MAX_CODE_GENERATION_ATTEMPTS):
            candidate = f"{prefix}-{self._suffix_factory()}"
            try:
                with transaction.atomic():
                    return Event.objects.create(**{**data, "code": candidate})
            except IntegrityError as exc:
                if _is_code_unique_violation(exc):
                    continue
                raise
        raise RuntimeError("Could not generate a unique event code")

    def _replace_lineup(self, event: Event, items: Sequence[Mapping[str, Any]]) -> None:
        """Replace all lineup performers for an event in exact array order."""
        event.lineup.all().delete()
        if not items:
            return
        performers = [
            EventPerformer(
                event=event,
                sort_order=index,
                name=item["name"],
                role=item.get("role", PerformerRole.PERFORMER),
                short_description=item.get("short_description", ""),
            )
            for index, item in enumerate(items)
        ]
        EventPerformer.objects.bulk_create(performers)

    def create(self, data: Mapping[str, Any]) -> Event:
        """Persist a new event, generating a unique code when omitted."""
        lineup = data.get("lineup")
        event_data = {key: value for key, value in data.items() if key != "lineup"}
        with transaction.atomic():
            if "code" in event_data:
                event = _run_with_code_error_mapping(lambda: Event.objects.create(**event_data))
            else:
                event = self._create_with_generated_code(event_data)
            if lineup is not None:
                self._replace_lineup(event, lineup)
            return event

    def update(self, event_id: int, data: Mapping[str, Any]) -> Event:
        """Lock and full-replace editable fields without touching seats_available."""
        with transaction.atomic():
            try:
                event = Event.objects.select_for_update().get(pk=event_id)
            except Event.DoesNotExist as exc:
                raise EventNotFound() from exc
            update_fields: list[str] = ["updated_at"]
            if "code" in data:
                event.code = data["code"]
                update_fields.append("code")
            for field in REQUIRED_UPDATE_FIELDS:
                setattr(event, field, data[field])
                update_fields.append(field)
            for field in OPTIONAL_TEXT_FIELDS:
                setattr(event, field, data.get(field, ""))
                update_fields.append(field)
            _run_with_code_error_mapping(lambda: event.save(update_fields=update_fields))
            if "lineup" in data:
                self._replace_lineup(event, data["lineup"])
            return event

    def delete(self, event_id: int) -> None:
        """Delete an event by id, raising EventNotFound or EventHasBookings."""
        if not is_valid_pk(event_id):
            raise EventNotFound()
        try:
            with transaction.atomic():
                deleted, _ = Event.objects.filter(pk=event_id).delete()
        except ProtectedError as exc:
            raise EventHasBookings() from exc
        except IntegrityError as exc:
            if Booking.objects.filter(event_id=event_id).exists():
                raise EventHasBookings() from exc
            raise
        if deleted == 0:
            raise EventNotFound()

    def add_seats(self, event_id: int, seats: int) -> Event:
        """Atomically increment seats_available with an INT32 capacity guard."""
        updated = Event.objects.filter(
            pk=event_id,
            seats_available__lte=INT32_MAX - seats,
        ).update(seats_available=F("seats_available") + seats)
        if updated == 0:
            if not Event.objects.filter(pk=event_id).exists():
                raise EventNotFound()
            raise DomainValidationError(
                {"seats": ["Adding this many seats would exceed the maximum capacity."]}
            )
        return Event.objects.get(pk=event_id)


def get_event_service() -> EventService:
    """Return the EventService instance for views and commands."""
    return EventService()

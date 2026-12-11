"""Unit and database tests for EventService."""

import ast
import inspect
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from django.db import IntegrityError, connection
from django.db.models.query import QuerySet
from django.test.utils import CaptureQueriesContext

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.exceptions import DomainValidationError, EventHasBookings, EventNotFound
from apps.common.validators import INT32_MAX
from apps.events.constants import DUPLICATE_CODE_MESSAGE, Category
from apps.events.models import Event
from apps.events.services import EventService, get_event_service
from apps.events.services import event_service as event_service_module
from tests.factories import make_booking, make_event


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


def _update_payload(**overrides) -> dict:
    """Build a valid six-field update dictionary for EventService.update."""
    payload = {
        "code": "upd-2027",
        "name": "Updated Show",
        "venue": "New Hall",
        "category": Category.THEATRE,
        "starts_at": datetime(2027, 6, 1, 20, 0, 0, tzinfo=UTC),
        "ticket_price": Decimal("79.50"),
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_update_changes_the_six_editable_fields() -> None:
    """EventService.update updates code, name, venue, category, starts_at, ticket_price."""
    event = make_event(code="OLD-1", seats_available=40)
    updated = get_event_service().update(event.id, _update_payload())
    assert updated.code == "UPD-2027"
    assert updated.name == "Updated Show"
    assert updated.venue == "New Hall"
    assert updated.category == Category.THEATRE
    assert updated.starts_at == datetime(2027, 6, 1, 20, 0, 0, tzinfo=UTC)
    assert updated.ticket_price == Decimal("79.50")


@pytest.mark.django_db
def test_update_does_not_write_seats_available() -> None:
    """The SQL UPDATE issued by update() must never touch seats_available."""
    event = make_event(code="SEAT-SAFE", seats_available=55)
    with CaptureQueriesContext(connection) as queries:
        get_event_service().update(event.id, _update_payload(code="SEAT-SAFE"))
    updates = [q["sql"] for q in queries if q["sql"].lstrip().upper().startswith("UPDATE")]
    assert len(updates) == 1
    assert "seats_available" not in updates[0]


@pytest.mark.django_db
def test_update_preserves_seats_changed_after_the_event_was_loaded() -> None:
    """Seat changes committed after an event is loaded survive EventService.update."""
    event = make_event(code="CONC-SEAT", seats_available=100)
    Event.objects.filter(pk=event.id).update(seats_available=18)
    updated = get_event_service().update(event.id, _update_payload(code="CONC-SEAT"))
    assert updated.seats_available == 18
    assert Event.objects.get(pk=event.id).seats_available == 18


@pytest.mark.django_db
def test_update_locks_the_row() -> None:
    """EventService.update loads the target row with SELECT ... FOR UPDATE."""
    event = make_event(code="LOCK-1")
    with CaptureQueriesContext(connection) as queries:
        get_event_service().update(event.id, _update_payload(code="LOCK-1"))
    selects = [q["sql"] for q in queries if "FOR UPDATE" in q["sql"].upper()]
    assert len(selects) == 1


@pytest.mark.django_db
def test_update_unknown_id_raises_event_not_found() -> None:
    """EventService.update raises EventNotFound when the id does not exist."""
    with pytest.raises(EventNotFound):
        get_event_service().update(999_999_999, _update_payload())


@pytest.mark.django_db
def test_update_duplicate_code_raises_domain_validation_error() -> None:
    """Updating to another event's code maps IntegrityError to DomainValidationError."""
    make_event(code="TAKEN-1")
    target = make_event(code="ORIG-1")
    with pytest.raises(DomainValidationError) as exc_info:
        get_event_service().update(target.id, _update_payload(code="  taken-1 "))
    assert exc_info.value.fields == {"code": [DUPLICATE_CODE_MESSAGE]}


@pytest.mark.django_db
def test_update_keeping_own_code_succeeds() -> None:
    """Updating while keeping the event's own code succeeds."""
    target = make_event(code="KEEP-1")
    updated = get_event_service().update(target.id, _update_payload(code="  keep-1 "))
    assert updated.code == "KEEP-1"


@pytest.mark.django_db
def test_update_sets_updated_at() -> None:
    """EventService.update advances the updated_at timestamp."""
    event = make_event(code="TIME-1")
    old_updated_at = event.updated_at - timedelta(minutes=5)
    Event.objects.filter(pk=event.id).update(updated_at=old_updated_at)
    updated = get_event_service().update(event.id, _update_payload(code="TIME-1"))
    assert updated.updated_at > old_updated_at


@pytest.mark.django_db
def test_delete_removes_event() -> None:
    """EventService.delete deletes the matching event row."""
    event = make_event(code="DEL-1")
    get_event_service().delete(event.id)
    assert not Event.objects.filter(pk=event.id).exists()


@pytest.mark.django_db
def test_delete_unknown_id_raises_event_not_found() -> None:
    """EventService.delete raises EventNotFound when id does not exist."""
    with pytest.raises(EventNotFound):
        get_event_service().delete(999_999_999)


@pytest.mark.django_db
def test_delete_only_removes_target_event() -> None:
    """Deleting one event leaves sibling event rows intact."""
    victim = make_event(code="VICTIM-1")
    survivor = make_event(code="KEEP-2")
    get_event_service().delete(victim.id)
    assert not Event.objects.filter(pk=victim.id).exists()
    assert Event.objects.filter(pk=survivor.id).exists()


@pytest.mark.django_db
def test_add_seats_increments_atomically() -> None:
    """EventService.add_seats increments seats_available and returns refreshed Event."""
    event = make_event(code="ADD-1", seats_available=20)
    updated = get_event_service().add_seats(event.id, 30)
    assert updated.seats_available == 50
    event.refresh_from_db()
    assert event.seats_available == 50


@pytest.mark.django_db
def test_add_seats_issues_one_update_before_any_event_select() -> None:
    """First events-table query is the atomic arithmetic UPDATE on seats_available."""
    event = make_event(code="SQL-ADD", seats_available=10)
    with CaptureQueriesContext(connection) as queries:
        get_event_service().add_seats(event.id, 15)
    events_sql = [q["sql"] for q in queries if "events_event" in q["sql"]]
    assert len(events_sql) >= 2
    assert events_sql[0].lstrip().upper().startswith("UPDATE")
    assert "seats_available" in events_sql[0]
    assert "+" in events_sql[0]


@pytest.mark.django_db
def test_add_seats_unknown_event_raises_event_not_found() -> None:
    """EventService.add_seats raises EventNotFound when the event does not exist."""
    with pytest.raises(EventNotFound):
        get_event_service().add_seats(999_999_999, 10)


@pytest.mark.django_db
def test_add_seats_over_int32_cap_raises_domain_validation_error_and_leaves_seats_unchanged() -> (
    None
):
    """Exceeding INT32_MAX raises DomainValidationError on seats without changing DB."""
    event = make_event(code="CAP-OVER", seats_available=INT32_MAX - 5)
    with pytest.raises(DomainValidationError) as exc_info:
        get_event_service().add_seats(event.id, 6)
    assert exc_info.value.fields == {
        "seats": ["Adding this many seats would exceed the maximum capacity."]
    }
    event.refresh_from_db()
    assert event.seats_available == INT32_MAX - 5


@pytest.mark.django_db
def test_add_seats_exactly_reaching_int32_max_succeeds() -> None:
    """Adding seats exactly up to INT32_MAX succeeds."""
    event = make_event(code="CAP-EXACT", seats_available=INT32_MAX - 10)
    updated = get_event_service().add_seats(event.id, 10)
    assert updated.seats_available == INT32_MAX


@pytest.mark.django_db
def test_delete_with_confirmed_booking_raises_event_has_bookings() -> None:
    """Deleting an event with a confirmed booking raises EventHasBookings."""
    booking = make_booking(status=Status.CONFIRMED)
    with pytest.raises(EventHasBookings):
        get_event_service().delete(booking.event_id)


@pytest.mark.django_db
def test_delete_with_only_cancelled_booking_raises_event_has_bookings() -> None:
    """Deleting an event that only has cancelled bookings also raises EventHasBookings."""
    booking = make_booking(status=Status.CANCELLED)
    with pytest.raises(EventHasBookings):
        get_event_service().delete(booking.event_id)


@pytest.mark.django_db
def test_blocked_delete_leaves_event_and_bookings_intact() -> None:
    """A blocked event delete leaves both Event and Booking rows unchanged."""
    booking = make_booking()
    with pytest.raises(EventHasBookings):
        get_event_service().delete(booking.event_id)
    assert Event.objects.filter(pk=booking.event_id).exists()
    assert Booking.objects.filter(pk=booking.pk).exists()


@pytest.mark.django_db
def test_failed_delete_leaves_outer_transaction_usable() -> None:
    """ProtectedError handling uses a savepoint so outer DB queries still succeed."""
    booking = make_booking()
    with pytest.raises(EventHasBookings):
        get_event_service().delete(booking.event_id)
    assert Event.objects.filter(pk=booking.event_id).count() == 1


@pytest.mark.django_db
def test_delete_event_without_bookings_still_works_when_other_events_have_bookings() -> None:
    """Deleting an unbooked event succeeds even while other events have bookings."""
    make_booking()
    unbooked = make_event(code="FREE-DEL")
    get_event_service().delete(unbooked.id)
    assert not Event.objects.filter(pk=unbooked.id).exists()


@pytest.mark.django_db
def test_delete_reraises_unrelated_integrity_error(monkeypatch) -> None:
    """EventService.delete re-raises IntegrityError when no booking blocks deletion."""
    event = make_event(code="REL-INT")

    def boom_delete(self):
        raise IntegrityError("unrelated constraint")

    monkeypatch.setattr(QuerySet, "delete", boom_delete)
    with pytest.raises(IntegrityError, match="unrelated constraint"):
        get_event_service().delete(event.id)

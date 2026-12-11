"""Transactional booking service enforcing guarded seat reservation and price snapshot."""

from datetime import datetime
from decimal import Decimal
from typing import Any

from django.db import transaction
from django.db.models import F

from apps.bookings.models import Booking
from apps.common.clock import Clock, get_clock
from apps.common.exceptions import (
    DomainError,
    EventAlreadyStarted,
    EventNotFound,
    NotEnoughSeats,
)
from apps.events.constants import is_valid_pk
from apps.events.models import Event
from apps.events.rules import has_started


class BookingService:
    """Application service for reserving tickets safely under concurrency."""

    def __init__(self, clock: Clock) -> None:
        """Initialize the service with an injected time source."""
        self._clock = clock

    def book(self, user: Any, event_id: int, tickets: int) -> Booking:
        """Reserve tickets atomically using a guarded UPDATE before reading price and inserting."""
        if type(tickets) is not int or tickets < 1:
            raise ValueError("tickets must be a positive integer.")
        if not is_valid_pk(event_id):
            raise EventNotFound()

        with transaction.atomic():
            now = self._clock.now()
            event = self._reserve_seats(event_id, tickets, now)
            return self._create_booking(user, event, tickets, now)

    def _reserve_seats(self, event_id: int, tickets: int, now: datetime) -> Event:
        """Atomically decrement seats if event is open, then read the locked row for pricing."""
        # Guard seats and start time in SQL first so concurrent requests serialize on the
        # row before any price read or booking insert occurs.
        updated = Event.objects.filter(
            pk=event_id,
            seats_available__gte=tickets,
            starts_at__gt=now,
        ).update(seats_available=F("seats_available") - tickets)
        if updated == 0:
            raise self._diagnose(event_id, tickets, now)
        # Read after UPDATE inside the same transaction so ticket_price is locked and fresh.
        return Event.objects.get(pk=event_id)

    def _diagnose(self, event_id: int, tickets: int, now: datetime) -> DomainError:
        """Determine why a conditional seat reservation matched zero rows."""
        event = Event.objects.filter(pk=event_id).first()
        if event is None:
            return EventNotFound()
        if has_started(event.starts_at, now):
            return EventAlreadyStarted()
        if event.seats_available < tickets:
            return NotEnoughSeats(f"Not enough seats available. Only {event.seats_available} left.")
        return NotEnoughSeats()

    def _create_booking(
        self,
        user: Any,
        event: Event,
        tickets: int,
        now: datetime,
    ) -> Booking:
        """Persist a confirmed booking snapshotting the event unit_price."""
        unit_price = event.ticket_price
        total_price = (unit_price * tickets).quantize(Decimal("0.01"))
        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            unit_price=unit_price,
            total_price=total_price,
            status=Booking.Status.CONFIRMED,
            booked_at=now,
        )


def get_booking_service() -> BookingService:
    """Resolve a BookingService using the active clock at request time."""
    return BookingService(get_clock())

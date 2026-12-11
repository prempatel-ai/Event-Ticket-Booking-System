"""Transactional booking service enforcing guarded seat reservation and price snapshot."""

from decimal import Decimal
from typing import Any

from django.db import transaction
from django.db.models import F

from apps.bookings.models import Booking
from apps.common.clock import Clock, get_clock
from apps.common.exceptions import NotEnoughSeats
from apps.events.models import Event


class BookingService:
    """Application service for reserving tickets safely under concurrency."""

    def __init__(self, clock: Clock) -> None:
        """Initialize the service with an injected time source."""
        self._clock = clock

    def book(self, user: Any, event_id: int, tickets: int) -> Booking:
        """Reserve tickets atomically using a guarded UPDATE before reading price and inserting."""
        if type(tickets) is not int or tickets < 1:
            raise ValueError("tickets must be a positive integer.")

        with transaction.atomic():
            now = self._clock.now()
            # Guard seat availability and start time in SQL first so concurrent transactions
            # serialize on the event row before any price read or booking insert occurs.
            updated = Event.objects.filter(
                pk=event_id,
                seats_available__gte=tickets,
                starts_at__gt=now,
            ).update(seats_available=F("seats_available") - tickets)
            if updated == 0:
                raise NotEnoughSeats()

            # Read after UPDATE inside the same transaction so ticket_price reflects the locked row.
            event = Event.objects.get(pk=event_id)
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

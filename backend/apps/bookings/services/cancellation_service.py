"""Transactional cancellation service restoring seats safely under concurrency."""

from datetime import datetime
from typing import Any

from django.db import transaction
from django.db.models import Case, F, Value, When

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.clock import Clock, get_clock
from apps.common.exceptions import (
    BookingAlreadyCancelled,
    BookingNotFound,
    EventAlreadyStarted,
    NotBookingOwner,
)
from apps.events.constants import is_valid_pk
from apps.events.models import Event
from apps.events.rules import has_started


class CancellationService:
    """Application service for owner-only booking cancellation and seat restoration."""

    def __init__(self, clock: Clock) -> None:
        """Initialize the service with an injected time source."""
        self._clock = clock

    def cancel(self, user: Any, booking_id: int) -> Booking:
        """Cancel a confirmed booking for its owner and restore event seats atomically."""
        with transaction.atomic():
            now = self._clock.now()
            booking = self._load_booking(booking_id)
            if booking.user_id != user.id:
                raise NotBookingOwner()
            if booking.status == Status.CANCELLED:
                raise BookingAlreadyCancelled()
            if has_started(booking.event.starts_at, now):
                raise EventAlreadyStarted()

            # Flip status conditionally BEFORE restoring seats so only the single transaction
            # that wins the row update increments seats_available. Both writes share this
            # transaction so any seat-restoration failure rolls back the cancellation flip.
            self._flip_status(booking.pk, now)
            self._restore_seats(booking.event_id, booking.tickets)
            booking.status = Status.CANCELLED
            booking.cancelled_at = now
            if booking.payment_status == "paid":
                booking.payment_status = "refunded"
            return booking

    def _load_booking(self, booking_id: int) -> Booking:
        """Load the booking with its event or raise BookingNotFound without locking."""
        if not is_valid_pk(booking_id):
            raise BookingNotFound()
        booking = Booking.objects.select_related("event").filter(pk=booking_id).first()
        if booking is None:
            raise BookingNotFound()
        return booking

    def _flip_status(self, booking_id: int, now: datetime) -> None:
        """Flip confirmed status atomically; 0 updated rows means another cancel won the race."""
        flipped = Booking.objects.filter(
            pk=booking_id,
            status=Status.CONFIRMED,
        ).update(
            status=Status.CANCELLED,
            cancelled_at=now,
            payment_status=Case(
                When(payment_status="paid", then=Value("refunded")),
                default=F("payment_status"),
            ),
        )
        if flipped == 0:
            raise BookingAlreadyCancelled()

    def _restore_seats(self, event_id: int, tickets: int) -> None:
        """Atomically return cancelled tickets to event.seats_available."""
        Event.objects.filter(pk=event_id).update(seats_available=F("seats_available") + tickets)


def get_cancellation_service() -> CancellationService:
    """Resolve a CancellationService using the active clock at request time."""
    return CancellationService(get_clock())

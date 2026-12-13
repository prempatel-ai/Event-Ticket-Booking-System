"""Razorpay order creation and verified booking service."""

from decimal import Decimal
from typing import Any

from apps.bookings.models import Booking
from apps.bookings.razorpay import RazorpayGateway, get_razorpay_gateway
from apps.bookings.services.booking_service import BookingService, get_booking_service
from apps.common.clock import Clock, get_clock
from apps.common.exceptions import (
    DomainValidationError,
    EventAlreadyStarted,
    EventNotFound,
    NotEnoughSeats,
    PaymentVerificationFailed,
)
from apps.events.constants import is_valid_pk
from apps.events.models import Event
from apps.events.rules import has_started


class PaymentService:
    """Coordinates Razorpay order creation, signature verification, and seat reservation."""

    def __init__(
        self,
        clock: Clock,
        gateway: RazorpayGateway,
        booking_service: BookingService,
    ) -> None:
        """Initialize with injected clock, Razorpay gateway, and booking service."""
        self._clock = clock
        self._gateway = gateway
        self._booking_service = booking_service

    def create_order(self, user: Any, event_id: int, tickets: int) -> dict[str, Any]:
        """Validate event availability and create a Razorpay order in paise."""
        if not is_valid_pk(event_id):
            raise EventNotFound()
        event = Event.objects.filter(pk=event_id).first()
        if event is None:
            raise EventNotFound()
        if has_started(event.starts_at, self._clock.now()):
            raise EventAlreadyStarted()
        if event.seats_available < tickets:
            raise NotEnoughSeats(f"Not enough seats available. Only {event.seats_available} left.")
        if event.ticket_price <= 0:
            raise DomainValidationError({"tickets": ["Free events do not require online payment."]})

        amount_paise = int((event.ticket_price * tickets * 100).quantize(Decimal("1")))
        order = self._gateway.create_order(
            amount_paise=amount_paise,
            currency="INR",
            receipt=f"evt_{event.pk}_u_{user.pk}",
            notes={
                "event_id": str(event.pk),
                "user_id": str(user.pk),
                "tickets": str(tickets),
            },
        )
        return {
            "keyId": order.key_id,
            "orderId": order.id,
            "amount": order.amount,
            "currency": order.currency,
            "eventName": event.name,
            "description": f"{tickets} x {event.name}",
            "prefill": {
                "name": getattr(user, "name", "") or "",
                "email": getattr(user, "email", "") or "",
            },
        }

    def verify_and_book(
        self,
        user: Any,
        event_id: int,
        tickets: int,
        order_id: str,
        payment_id: str,
        signature: str,
    ) -> tuple[Booking, bool]:
        """Verify Razorpay signature and atomically reserve seats + create booking."""
        if not self._gateway.verify_signature(order_id, payment_id, signature):
            raise PaymentVerificationFailed()

        existing = (
            Booking.objects.select_related("event")
            .filter(user=user, payment_id=payment_id)
            .first()
        )
        if existing is not None:
            return existing, False

        booking = self._booking_service.book(
            user,
            event_id,
            tickets,
            payment_provider="razorpay",
            payment_order_id=order_id,
            payment_id=payment_id,
            payment_status="paid",
        )
        return booking, True


def get_payment_service() -> PaymentService:
    """Resolve PaymentService using active clock, Razorpay gateway, and BookingService."""
    return PaymentService(
        clock=get_clock(),
        gateway=get_razorpay_gateway(),
        booking_service=get_booking_service(),
    )

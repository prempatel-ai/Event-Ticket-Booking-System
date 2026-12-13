"""Read-only database selectors for querying bookings and admin activity."""

from datetime import datetime
from typing import Any

from django.db.models import QuerySet

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.events.models import Event


def bookings_for_user(user: Any) -> QuerySet[Booking]:
    """Return bookings for `user` with preloaded event summaries, newest first."""
    return Booking.objects.filter(user=user).select_related("event").order_by("-booked_at", "-id")


def all_bookings_for_admin(limit: int = 500) -> QuerySet[Booking]:
    """Return all bookings with preloaded event and user, newest first."""
    return (
        Booking.objects.select_related("event", "user")
        .order_by("-booked_at", "-id")[:limit]
    )


def _booking_activity_items(bookings: list[Booking]) -> list[dict[str, Any]]:
    """Map bookings and cancellations into activity feed entries."""
    items: list[dict[str, Any]] = []
    for b in bookings:
        actor = b.user.name or b.user.email
        unit = "ticket" if b.tickets == 1 else "tickets"
        items.append(
            {
                "id": f"bk-{b.id}",
                "type": "booking",
                "actor": actor,
                "actorEmail": b.user.email,
                "action": f"booked {b.tickets} {unit} for",
                "target": b.event.name,
                "detail": f"{b.reference} · ₹{int(b.total_price):,}",
                "badge": "Confirmed",
                "tone": "ok",
                "timestamp": b.booked_at.isoformat(),
                "eventId": str(b.event_id),
                "reference": b.reference,
            }
        )
        if b.status == Status.CANCELLED and b.cancelled_at:
            items.append(
                {
                    "id": f"cancel-{b.id}",
                    "type": "cancellation",
                    "actor": actor,
                    "actorEmail": b.user.email,
                    "action": f"cancelled {b.tickets} {unit} for",
                    "target": b.event.name,
                    "detail": f"{b.reference} · Refund ₹{int(b.total_price):,}",
                    "badge": "Cancelled",
                    "tone": "no",
                    "timestamp": b.cancelled_at.isoformat(),
                    "eventId": str(b.event_id),
                    "reference": b.reference,
                }
            )
    return items


def _event_activity_items(events: list[Event]) -> list[dict[str, Any]]:
    """Map event creations into activity feed entries."""
    return [
        {
            "id": f"ev-{e.id}",
            "type": "event",
            "actor": "Admin",
            "actorEmail": "",
            "action": "published event",
            "target": e.name,
            "detail": f"{e.code} · {e.seats_available:,} seats · ₹{int(e.ticket_price):,}",
            "badge": "Event",
            "tone": "ps",
            "timestamp": e.created_at.isoformat(),
            "eventId": str(e.id),
            "reference": e.code,
        }
        for e in events
    ]


def admin_activity_feed(now: datetime, limit: int = 50) -> dict[str, Any]:
    """Return chronological activity items and real DB summary counts from PostgreSQL."""
    recent_bookings = list(
        Booking.objects.select_related("event", "user").order_by("-booked_at", "-id")[:limit]
    )
    recent_cancelled = list(
        Booking.objects.select_related("event", "user")
        .filter(status=Status.CANCELLED, cancelled_at__isnull=False)
        .order_by("-cancelled_at", "-id")[:limit]
    )
    seen_ids = {b.id for b in recent_bookings}
    bookings = recent_bookings + [b for b in recent_cancelled if b.id not in seen_ids]

    events = list(Event.objects.order_by("-created_at", "-id")[:limit])
    today = now.date()

    items = _booking_activity_items(bookings) + _event_activity_items(events)
    items.sort(key=lambda item: item["timestamp"], reverse=True)

    bookings_today = Booking.objects.filter(
        status=Status.CONFIRMED, booked_at__date=today
    ).count()
    tickets_today = sum(
        Booking.objects.filter(status=Status.CONFIRMED, booked_at__date=today).values_list(
            "tickets", flat=True
        )
    )
    cancellations = Booking.objects.filter(status=Status.CANCELLED).count()
    events_created = Event.objects.filter(created_at__date=today).count()

    return {
        "summary": {
            "bookingsToday": bookings_today,
            "ticketsToday": tickets_today,
            "cancellations": cancellations,
            "eventsCreated": events_created,
        },
        "items": items[:limit],
    }

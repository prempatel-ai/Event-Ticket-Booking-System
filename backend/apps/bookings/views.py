"""HTTP views for booking endpoints."""

from datetime import timedelta

from django.conf import settings
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.constants import Status
from apps.bookings.models import Booking, UserNotification
from apps.bookings.selectors import (
    admin_activity_feed,
    all_bookings_for_admin,
    bookings_for_user,
)
from apps.bookings.serializers import (
    AdminBookingSerializer,
    BookingSerializer,
    BookRequestSerializer,
    PaymentVerifySerializer,
    UserNotificationSerializer,
)
from apps.bookings.services import (
    get_booking_service,
    get_cancellation_service,
    get_payment_service,
)
from apps.common.clock import get_clock
from apps.common.permissions import IsStaffUser


class BookView(APIView):
    """Authenticated endpoint for reserving tickets on an event."""

    def post(self, request: Request, pk: int) -> Response:
        """Validate ticket count, reserve seats atomically, and return the booking."""
        serializer = BookRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = get_booking_service().book(
            request.user,
            pk,
            serializer.validated_data["tickets"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class CancelView(APIView):
    """Authenticated endpoint for cancelling a booking owned by the caller."""

    def post(self, request: Request, pk: int) -> Response:
        """Cancel the target booking if owned and open, ignoring any request body."""
        booking = get_cancellation_service().cancel(request.user, pk)
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)


class MyBookingsView(APIView):
    """Authenticated endpoint returning the caller's bookings newest first."""

    def get(self, request: Request) -> Response:
        """Return serialized bookings for the authenticated user."""
        queryset = bookings_for_user(request.user)
        return Response(BookingSerializer(queryset, many=True).data)


class AdminBookingsView(APIView):
    """Staff-only endpoint returning all bookings across users, newest first."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def get(self, request: Request) -> Response:
        """Return serialized bookings with guest details for admin tables."""
        queryset = all_bookings_for_admin()
        return Response(AdminBookingSerializer(queryset, many=True).data)


class AdminActivityView(APIView):
    """Staff-only endpoint returning chronological activity derived from DB rows."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def get(self, request: Request) -> Response:
        """Return activity summary counts and recent activity feed items."""
        raw_limit = request.query_params.get("limit", "50")
        try:
            limit = max(1, min(100, int(raw_limit)))
        except (TypeError, ValueError):
            limit = 50
        return Response(admin_activity_feed(get_clock().now(), limit=limit))


class MyNotificationsView(APIView):
    """Authenticated endpoint returning the caller's notifications newest first."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return unread count and up to 30 recent notifications for request.user."""
        qs = UserNotification.objects.filter(user=request.user).order_by("-created_at", "-id")
        unread_count = qs.filter(is_read=False).count()
        items = UserNotificationSerializer(qs[:30], many=True).data
        return Response({"unreadCount": unread_count, "items": items})


class MarkNotificationsReadView(APIView):
    """Authenticated endpoint marking caller's notifications as read."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        """Mark all (or a specific id) notifications for request.user as read."""
        notif_id = request.data.get("id") if isinstance(request.data, dict) else None
        qs = UserNotification.objects.filter(user=request.user, is_read=False)
        if notif_id is not None:
            qs = qs.filter(pk=notif_id)
        qs.update(is_read=True)
        return Response({"ok": True})


class MyBookingCheckinsView(APIView):
    """Authenticated endpoint returning check-in timestamps for caller's bookings."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return { '<booking_id>': { checkedInAt, checkedInGate } } for checked-in bookings."""
        rows = Booking.objects.filter(
            user=request.user, checked_in_at__isnull=False
        ).values_list("id", "checked_in_at", "checked_in_gate")
        return Response(
            {
                str(bid): {
                    "checkedInAt": ts.isoformat(),
                    "checkedInGate": gate or "Gate A",
                }
                for bid, ts, gate in rows
            }
        )


class AdminCheckInView(APIView):
    """Staff-only endpoint validating and checking in a ticket by reference code."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def post(self, request: Request) -> Response:
        """Check in a confirmed ticket once; reject invalid, cancelled, or already-used tickets."""
        body = request.data if isinstance(request.data, dict) else {}
        ref = str(body.get("reference") or "").strip().upper()
        gate = str(body.get("gate") or "Gate A").strip()[:32] or "Gate A"
        event_id = body.get("event_id")
        if not ref:
            return Response(
                {"status": "invalid", "message": "Enter a ticket reference code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            booking = (
                Booking.objects.select_for_update()
                .select_related("event", "user")
                .filter(reference__iexact=ref)
                .first()
            )
            if booking is None:
                return Response(
                    {"status": "invalid", "message": f"Ticket {ref} not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            if event_id and str(booking.event_id) != str(event_id):
                return Response(
                    {
                        "status": "wrong_event",
                        "message": f"Ticket belongs to {booking.event.name}.",
                        "booking": AdminBookingSerializer(booking).data,
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            if booking.status == Status.CANCELLED:
                return Response(
                    {
                        "status": "cancelled",
                        "message": "This booking was cancelled.",
                        "booking": AdminBookingSerializer(booking).data,
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            if booking.checked_in_at is not None:
                return Response(
                    {
                        "status": "used",
                        "message": "Ticket already checked in.",
                        "checkedInAt": booking.checked_in_at.isoformat(),
                        "checkedInGate": booking.checked_in_gate,
                        "booking": AdminBookingSerializer(booking).data,
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            booking.checked_in_at = get_clock().now()
            booking.checked_in_gate = gate
            booking.save(update_fields=["checked_in_at", "checked_in_gate"])

        return Response(
            {
                "status": "valid",
                "checkedInAt": booking.checked_in_at.isoformat(),
                "checkedInGate": booking.checked_in_gate,
                "booking": AdminBookingSerializer(booking).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminCheckInSummaryView(APIView):
    """Staff-only endpoint returning live check-in stats, recent scans, and searchable tickets."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def get(self, request: Request) -> Response:
        """Return real gate check-in summary for an optional event_id from PostgreSQL."""
        event_id = request.query_params.get("event_id")
        base_qs = Booking.objects.select_related("event", "user")
        if event_id:
            base_qs = base_qs.filter(event_id=event_id)

        confirmed_qs = base_qs.filter(status=Status.CONFIRMED)
        all_rows = list(confirmed_qs.order_by("-booked_at", "-id")[:200])
        checked_rows = sorted(
            [b for b in all_rows if b.checked_in_at is not None],
            key=lambda b: b.checked_in_at,
            reverse=True,
        )
        checked_in_tickets = sum(b.tickets for b in checked_rows)
        total_tickets = sum(b.tickets for b in all_rows)
        percent = round((checked_in_tickets * 100) / total_tickets) if total_tickets > 0 else 0

        gate_counts = {"A": 0, "B": 0, "C": 0}
        for b in checked_rows:
            g = (b.checked_in_gate or "Gate A").replace("Gate ", "").strip().upper()
            if g in gate_counts:
                gate_counts[g] += b.tickets
            else:
                gate_counts["A"] += b.tickets

        now = get_clock().now()
        recent_10m = sum(
            b.tickets
            for b in checked_rows
            if (now - b.checked_in_at).total_seconds() <= 600
        )
        rate_per_min = round(recent_10m / 10, 1) if recent_10m > 0 else 0
        cancelled_count = base_qs.filter(status=Status.CANCELLED).count()

        return Response(
            {
                "checkedIn": checked_in_tickets,
                "totalTickets": total_tickets,
                "stillToArrive": max(0, total_tickets - checked_in_tickets),
                "percent": percent,
                "rateLabel": f"{rate_per_min} / min",
                "gates": [
                    {"gate": g, "count": gate_counts[g]} for g in ("A", "B", "C")
                ],
                "rejectedTotal": 0,
                "rejectedBreakdown": [
                    {"label": "Already used", "count": 0, "tone": "wa"},
                    {"label": "Cancelled", "count": cancelled_count, "tone": "no"},
                    {"label": "Wrong event", "count": 0, "tone": "no"},
                ],
                "recentScans": AdminBookingSerializer(checked_rows[:20], many=True).data,
                "tickets": AdminBookingSerializer(all_rows[:100], many=True).data,
            }
        )


class AdminSpreadBookingsView(APIView):
    """Staff-only utility to distribute @eventhub.in seeded bookings across the last 21 days."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def post(self, request: Request) -> Response:
        """Spread seeded guest bookings across 0..20 days ago in PostgreSQL for 21-day charts."""
        now = get_clock().now()
        rows = list(
            Booking.objects.filter(user__email__endswith="@eventhub.in").order_by("id")
        )
        for idx, b in enumerate(rows):
            days_ago = idx % 21
            target_dt = now - timedelta(days=days_ago, hours=(idx * 3) % 12)
            b.booked_at = target_dt
            if b.status == Status.CANCELLED and b.cancelled_at:
                b.cancelled_at = target_dt + timedelta(hours=1)
        Booking.objects.bulk_update(rows, ["booked_at", "cancelled_at"])
        return Response({"updated": len(rows)})


class CreatePaymentOrderView(APIView):
    """Authenticated endpoint that creates a Razorpay order for an event booking."""

    def post(self, request: Request, pk: int) -> Response:
        """Validate ticket count and availability, then create a Razorpay order."""
        serializer = BookRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order_data = get_payment_service().create_order(
            request.user,
            pk,
            serializer.validated_data["tickets"],
        )
        return Response(order_data, status=status.HTTP_200_OK)


class VerifyPaymentView(APIView):
    """Authenticated endpoint that verifies a Razorpay payment and creates the booking."""

    def post(self, request: Request, pk: int) -> Response:
        """Verify HMAC signature, reserve seats atomically, and return the booking."""
        serializer = PaymentVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        booking, created = get_payment_service().verify_and_book(
            request.user,
            pk,
            data["tickets"],
            data["razorpay_order_id"],
            data["razorpay_payment_id"],
            data["razorpay_signature"],
        )
        payload = BookingSerializer(booking).data
        payload["payment_provider"] = booking.payment_provider
        payload["payment_order_id"] = booking.payment_order_id
        payload["payment_id"] = booking.payment_id
        payload["payment_status"] = booking.payment_status
        return Response(
            payload,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AdminPaymentStatusView(APIView):
    """Staff-only endpoint reporting Razorpay configuration status without exposing secrets."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def get(self, request: Request) -> Response:
        """Return whether Razorpay keys are configured and whether test or live mode is active."""
        key_id = getattr(settings, "RAZORPAY_KEY_ID", "").strip()
        key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "").strip()
        configured = bool(key_id and key_secret)
        if not configured:
            mode = "unconfigured"
            prefix = ""
        elif key_id.startswith("rzp_test_"):
            mode = "test"
            prefix = key_id[:14] + "…"
        else:
            mode = "live"
            prefix = key_id[:14] + "…"
        return Response({"configured": configured, "mode": mode, "keyPrefix": prefix})

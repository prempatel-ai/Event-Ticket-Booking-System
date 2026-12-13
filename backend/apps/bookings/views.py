"""HTTP views for booking endpoints."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.selectors import (
    admin_activity_feed,
    all_bookings_for_admin,
    bookings_for_user,
)
from apps.bookings.serializers import (
    AdminBookingSerializer,
    BookingSerializer,
    BookRequestSerializer,
)
from apps.bookings.services import get_booking_service, get_cancellation_service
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

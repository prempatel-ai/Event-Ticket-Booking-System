"""HTTP views for listing, searching, and managing events."""

from rest_framework import status
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.clock import get_clock
from apps.common.permissions import IsStaffUser
from apps.events.selectors import get_event, search_events, upcoming_events
from apps.events.serializers import (
    AddSeatsSerializer,
    EventListParamsSerializer,
    EventSearchParamsSerializer,
    EventSerializer,
    EventUpdateSerializer,
    EventWriteSerializer,
)
from apps.events.services import get_event_service


class EventListView(APIView):
    """Endpoint returning upcoming events (public GET) and creating events (admin POST)."""

    def get_permissions(self) -> list[BasePermission]:
        """Allow public reads on GET and require staff permissions on POST."""
        if self.request.method == "POST":
            return [IsAuthenticated(), IsStaffUser()]
        return [AllowAny()]

    def get(self, request: Request) -> Response:
        """Validate list query params and return serialized events."""
        params = EventListParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        queryset = upcoming_events(
            get_clock(),
            include_past=params.validated_data["include_past"],
        )
        return Response(EventSerializer(queryset, many=True).data)

    def post(self, request: Request) -> Response:
        """Create a new event for staff administrators."""
        serializer = EventWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = get_event_service().create(serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventSearchView(APIView):
    """Public endpoint for searching and filtering events."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        """Validate search query params and return matching serialized events."""
        params = EventSearchParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        queryset = search_events(params.validated_data, get_clock())
        return Response(EventSerializer(queryset, many=True).data)


class EventDetailView(APIView):
    """Admin-only endpoint for updating (PUT) and deleting (DELETE) an event."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def put(self, request: Request, pk: int) -> Response:
        """Replace editable fields on an event after verifying existence."""
        event = get_event(pk)
        serializer = EventUpdateSerializer(instance=event, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = get_event_service().update(pk, serializer.validated_data)
        return Response(EventSerializer(updated).data)

    def delete(self, request: Request, pk: int) -> Response:
        """Delete an event for staff administrators."""
        get_event_service().delete(pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventAddSeatsView(APIView):
    """Admin-only endpoint for atomically adding seats to an event."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def post(self, request: Request, pk: int) -> Response:
        """Verify event existence, validate seat increment, and apply atomically."""
        get_event(pk)
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = get_event_service().add_seats(pk, serializer.validated_data["seats"])
        return Response(EventSerializer(updated).data)

"""HTTP views for listing, searching, and managing events."""

from django.http import HttpResponse
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.clock import get_clock
from apps.common.parsers import StrictJSONParser
from apps.common.permissions import IsStaffUser
from apps.events.selectors import (
    event_images_for_event,
    event_lineup_for_event,
    get_event,
    get_event_image,
    get_event_performer,
    get_event_performer_photo,
    get_event_with_lineup,
    search_events,
    upcoming_events,
)
from apps.events.serializers import (
    AddSeatsSerializer,
    EventCheckInToggleSerializer,
    EventDetailSerializer,
    EventImageSerializer,
    EventImageUploadSerializer,
    EventListParamsSerializer,
    EventPerformerSerializer,
    EventPerformerWriteSerializer,
    EventSearchParamsSerializer,
    EventSerializer,
    EventUpdateSerializer,
    EventWriteSerializer,
)
from apps.events.services import (
    get_event_image_service,
    get_event_service,
    get_lineup_service,
)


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
        return Response(EventDetailSerializer(event).data, status=status.HTTP_201_CREATED)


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
    """Public GET detail and admin-only PUT/DELETE for a single event."""

    def get_permissions(self) -> list[BasePermission]:
        """Allow public reads; require authenticated staff for updates and deletes."""
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), IsStaffUser()]

    def get(self, request: Request, pk: int) -> Response:
        """Return event details with ordered lineup."""
        event = get_event_with_lineup(pk)
        return Response(EventDetailSerializer(event).data)

    def put(self, request: Request, pk: int) -> Response:
        """Replace editable fields on an event after verifying existence."""
        event = get_event(pk)
        serializer = EventUpdateSerializer(instance=event, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = get_event_service().update(pk, serializer.validated_data)
        return Response(EventDetailSerializer(get_event_with_lineup(updated.pk)).data)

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


class EventCheckInToggleView(APIView):
    """Admin-only endpoint to start or stop gate check-in and notify ticket holders."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def post(self, request: Request, pk: int) -> Response:
        """Open or close gate check-in for the target event."""
        serializer = EventCheckInToggleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        open_check_in = serializer.validated_data.get("open", True)
        event, notified_users = get_event_service().set_check_in_status(pk, open_check_in)
        return Response(
            {
                "event": EventSerializer(event).data,
                "notified_users": notified_users,
            }
        )


def _binary_image_response(data: bytes | memoryview, content_type: str) -> HttpResponse:
    """Return raw image bytes with Content-Type and public cache headers."""
    response = HttpResponse(bytes(data), content_type=content_type)
    response["Cache-Control"] = "public, max-age=3600"
    return response


def _parse_performer_payload(request_data: dict) -> dict:
    """Validate EventPerformerWriteSerializer input and read optional photo bytes."""
    serializer = EventPerformerWriteSerializer(data=request_data)
    serializer.is_valid(raise_exception=True)
    validated = serializer.validated_data
    photo = validated.get("photo")
    return {
        "name": validated["name"],
        "role": validated["role"],
        "short_description": validated["short_description"],
        "photo_bytes": photo.read() if photo is not None else None,
        "remove_photo": validated["remove_photo"],
    }


class EventImageListCreateView(APIView):
    """List event image metadata (public GET) or upload a photo (admin POST)."""

    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self) -> list[BasePermission]:
        """Allow public reads on GET and require staff permissions on POST."""
        if self.request.method == "POST":
            return [IsAuthenticated(), IsStaffUser()]
        return [AllowAny()]

    def get(self, request: Request, pk: int) -> Response:
        """Return ordered image metadata for the given event."""
        images = event_images_for_event(pk)
        return Response(EventImageSerializer(images, many=True).data)

    def post(self, request: Request, pk: int) -> Response:
        """Upload a JPG, PNG, or WebP image for an event (max 6 images, 5 MB each)."""
        get_event(pk)
        serializer = EventImageUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded = serializer.validated_data["image"]
        image = get_event_image_service().add_image(
            pk,
            data=uploaded.read(),
            filename=uploaded.name or "",
        )
        return Response(EventImageSerializer(image).data, status=status.HTTP_201_CREATED)


class EventImageDetailView(APIView):
    """Serve raw image bytes (public GET) or delete an event image (admin DELETE)."""

    def get_permissions(self) -> list[BasePermission]:
        """Allow public reads on GET and require staff permissions on DELETE."""
        if self.request.method == "DELETE":
            return [IsAuthenticated(), IsStaffUser()]
        return [AllowAny()]

    def get(self, request: Request, pk: int, image_id: int) -> HttpResponse:
        """Return raw image bytes stored in PostgreSQL."""
        image = get_event_image(pk, image_id)
        return _binary_image_response(image.data, image.content_type)

    def delete(self, request: Request, pk: int, image_id: int) -> Response:
        """Delete an event image and promote the next image if it was cover."""
        get_event_image_service().delete_image(pk, image_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventImageCoverView(APIView):
    """Admin-only endpoint promoting an event image to be the cover."""

    permission_classes = [IsAuthenticated, IsStaffUser]

    def post(self, request: Request, pk: int, image_id: int) -> Response:
        """Mark the target image as the event's single cover image."""
        image = get_event_image_service().set_cover(pk, image_id)
        return Response(EventImageSerializer(image).data)


class EventLineupListCreateView(APIView):
    """List lineup performers (public GET) or add a performer (admin POST)."""

    parser_classes = [StrictJSONParser, MultiPartParser, FormParser]

    def get_permissions(self) -> list[BasePermission]:
        """Allow public reads on GET and require staff permissions on POST."""
        if self.request.method == "POST":
            return [IsAuthenticated(), IsStaffUser()]
        return [AllowAny()]

    def get(self, request: Request, pk: int) -> Response:
        """Return ordered lineup entries for the given event."""
        performers = event_lineup_for_event(pk)
        return Response(EventPerformerSerializer(performers, many=True).data)

    def post(self, request: Request, pk: int) -> Response:
        """Add a performer with optional photo to an event lineup."""
        get_event(pk)
        payload = _parse_performer_payload(request.data)
        performer = get_lineup_service().add_performer(
            pk,
            name=payload["name"],
            role=payload["role"],
            short_description=payload["short_description"],
            photo_bytes=payload["photo_bytes"],
        )
        return Response(EventPerformerSerializer(performer).data, status=status.HTTP_201_CREATED)


class EventLineupDetailView(APIView):
    """Admin-only endpoint updating or deleting a lineup performer."""

    parser_classes = [StrictJSONParser, MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated, IsStaffUser]

    def put(self, request: Request, pk: int, performer_id: int) -> Response:
        """Replace a lineup performer's fields and optionally update or clear photo."""
        get_event_performer(pk, performer_id)
        payload = _parse_performer_payload(request.data)
        performer = get_lineup_service().update_performer(pk, performer_id, **payload)
        return Response(EventPerformerSerializer(performer).data)

    def delete(self, request: Request, pk: int, performer_id: int) -> Response:
        """Delete a lineup performer from the event."""
        get_lineup_service().delete_performer(pk, performer_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventPerformerPhotoView(APIView):
    """Public endpoint serving a lineup performer's photo bytes from PostgreSQL."""

    permission_classes = [AllowAny]

    def get(self, request: Request, pk: int, performer_id: int) -> HttpResponse:
        """Return raw photo bytes for the performer or 404 when absent."""
        performer = get_event_performer_photo(pk, performer_id)
        return _binary_image_response(performer.photo_data, performer.photo_content_type)


class EventCoversView(APIView):
    """Public endpoint returning a map of event_id -> cover image URL."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        """Return { '<event_id>': '/api/events/<event_id>/images/<id>' } for events with images."""
        from apps.events.models import EventImage

        covers: dict[str, str] = {}
        rows = EventImage.objects.order_by("-is_cover", "sort_order", "id").values_list(
            "event_id", "id"
        )
        for event_id, image_id in rows:
            key = str(event_id)
            if key not in covers:
                covers[key] = f"/api/events/{event_id}/images/{image_id}"
        return Response(covers)

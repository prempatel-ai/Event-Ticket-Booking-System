"""Test-only URLconf for exercising error handling and authentication behavior."""

from django.urls import path
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.common.exceptions import (
    BookingAlreadyCancelled,
    BookingNotFound,
    DomainError,
    DomainValidationError,
    EventAlreadyStarted,
    EventHasBookings,
    EventImageNotFound,
    EventNotFound,
    EventPerformerNotFound,
    InvalidCredentials,
    NotBookingOwner,
    NotEnoughSeats,
)

DOMAIN_ERRORS_BY_NAME: dict[str, type[DomainError]] = {
    "InvalidCredentials": InvalidCredentials,
    "NotBookingOwner": NotBookingOwner,
    "EventNotFound": EventNotFound,
    "EventImageNotFound": EventImageNotFound,
    "EventPerformerNotFound": EventPerformerNotFound,
    "BookingNotFound": BookingNotFound,
    "NotEnoughSeats": NotEnoughSeats,
    "EventAlreadyStarted": EventAlreadyStarted,
    "BookingAlreadyCancelled": BookingAlreadyCancelled,
    "EventHasBookings": EventHasBookings,
}


class _SamplePayloadSerializer(serializers.Serializer):
    """Serializer with field-level, nested, and cross-field validation rules."""

    name = serializers.CharField(required=True)
    count = serializers.IntegerField(required=False)
    confirm_count = serializers.IntegerField(required=False)

    def validate(self, attrs: dict) -> dict:
        """Raise a non-field error when count and confirm_count differ."""
        if "count" in attrs and "confirm_count" in attrs:
            if attrs["count"] != attrs["confirm_count"]:
                raise serializers.ValidationError("Count values must match.")
        return attrs


@api_view(["GET"])
@permission_classes([AllowAny])
def raise_domain_error_view(request, name: str) -> Response:
    """Instantiate and raise the named DomainError subclass."""
    exc_cls = DOMAIN_ERRORS_BY_NAME[name]
    custom_message = request.query_params.get("message")
    raise exc_cls(custom_message) if custom_message else exc_cls()


@api_view(["POST"])
@permission_classes([AllowAny])
def validation_view(request) -> Response:
    """Validate sample payload to trigger DRF ValidationError responses."""
    serializer = _SamplePayloadSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def protected_view(request) -> Response:
    """Return ok only for authenticated requests."""
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([AllowAny])
def boom_view(request) -> Response:
    """Raise an unhandled exception to test the 500 JSON error path."""
    raise RuntimeError("internal secret boom")


@api_view(["GET"])
@permission_classes([AllowAny])
def only_get_view(request) -> Response:
    """Accept GET only so POST/DELETE trigger MethodNotAllowed."""
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([AllowAny])
def json_only_view(request) -> Response:
    """Access request.data to trigger JSON parse or content-type errors."""
    return Response({"received": request.data})


@api_view(["GET"])
@permission_classes([AllowAny])
def raise_domain_validation_view(request) -> Response:
    """Raise DomainValidationError with or without sample fields."""
    if request.query_params.get("with_fields") == "true":
        raise DomainValidationError({"code": ["An event with this code already exists."]})
    raise DomainValidationError()


handler500 = "apps.common.error_handler.json_server_error"

urlpatterns = [
    path("api/test/raise/<str:name>", raise_domain_error_view),
    path("api/test/raise-validation", raise_domain_validation_view),
    path("api/test/validation", validation_view),
    path("api/test/protected", protected_view),
    path("api/test/boom", boom_view),
    path("api/test/only-get", only_get_view),
    path("api/test/json-only", json_only_view),
]

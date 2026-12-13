"""Unified DRF exception handler and JSON 500 error view for /api/* routes."""

from typing import Any

from django.http import Http404, HttpRequest, HttpResponse, JsonResponse
from django.views.defaults import server_error
from rest_framework import status
from rest_framework.exceptions import (
    AuthenticationFailed,
    MethodNotAllowed,
    NotAuthenticated,
    NotFound,
    ParseError,
    PermissionDenied,
    UnsupportedMediaType,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.settings import api_settings
from rest_framework.views import exception_handler as drf_default_exception_handler
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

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
    GoogleNotConfigured,
    GoogleUnavailable,
    InvalidCredentials,
    InvalidGoogleToken,
    NotBookingOwner,
    NotEnoughSeats,
    PaymentGatewayError,
    PaymentNotConfigured,
    PaymentVerificationFailed,
)

STATUS_BY_EXCEPTION: dict[type[DomainError], int] = {
    DomainValidationError: status.HTTP_400_BAD_REQUEST,
    PaymentVerificationFailed: status.HTTP_400_BAD_REQUEST,
    InvalidCredentials: status.HTTP_401_UNAUTHORIZED,
    InvalidGoogleToken: status.HTTP_401_UNAUTHORIZED,
    NotBookingOwner: status.HTTP_403_FORBIDDEN,
    EventNotFound: status.HTTP_404_NOT_FOUND,
    EventImageNotFound: status.HTTP_404_NOT_FOUND,
    EventPerformerNotFound: status.HTTP_404_NOT_FOUND,
    BookingNotFound: status.HTTP_404_NOT_FOUND,
    NotEnoughSeats: status.HTTP_409_CONFLICT,
    EventAlreadyStarted: status.HTTP_409_CONFLICT,
    BookingAlreadyCancelled: status.HTTP_409_CONFLICT,
    EventHasBookings: status.HTTP_409_CONFLICT,
    PaymentGatewayError: status.HTTP_502_BAD_GATEWAY,
    GoogleNotConfigured: status.HTTP_503_SERVICE_UNAVAILABLE,
    GoogleUnavailable: status.HTTP_503_SERVICE_UNAVAILABLE,
    PaymentNotConfigured: status.HTTP_503_SERVICE_UNAVAILABLE,
}

STATIC_ERROR_SPECS: list[tuple[tuple[type[Exception], ...], int, str, str]] = [
    (
        (InvalidToken, TokenError, AuthenticationFailed),
        status.HTTP_401_UNAUTHORIZED,
        "invalid_token",
        "Invalid or expired token.",
    ),
    (
        (NotAuthenticated,),
        status.HTTP_401_UNAUTHORIZED,
        "not_authenticated",
        "Authentication credentials were not provided.",
    ),
    (
        (PermissionDenied,),
        status.HTTP_403_FORBIDDEN,
        "permission_denied",
        "You do not have permission to perform this action.",
    ),
    (
        (Http404, NotFound),
        status.HTTP_404_NOT_FOUND,
        "not_found",
        "Not found.",
    ),
    (
        (MethodNotAllowed,),
        status.HTTP_405_METHOD_NOT_ALLOWED,
        "method_not_allowed",
        "Method not allowed.",
    ),
    (
        (ParseError,),
        status.HTTP_400_BAD_REQUEST,
        "validation_error",
        "Malformed JSON body.",
    ),
    (
        (UnsupportedMediaType,),
        status.HTTP_400_BAD_REQUEST,
        "validation_error",
        "Unsupported content type. Use application/json.",
    ),
]


def _build_error_response(
    http_status: int,
    code: str,
    message: str,
    fields: dict[str, list[str]] | None = None,
) -> Response:
    """Build a JSON Response wrapped in the standard error envelope."""
    error_body: dict[str, Any] = {"code": code, "message": message}
    if fields is not None:
        error_body["fields"] = fields
    return Response({"error": error_body}, status=http_status)


def _flatten_validation_detail(
    detail: Any,
    prefix: str = "",
    target: dict[str, list[str]] | None = None,
) -> dict[str, list[str]]:
    """Flatten DRF ValidationError detail structures to `{field: [messages]}`.

    Nested dicts are flattened using dotted keys (`parent.child`), and top-level
    lists or DRF's non-field key are normalized under `non_field_errors`.
    """
    fields = target if target is not None else {}
    if isinstance(detail, dict):
        for raw_key, value in detail.items():
            key = (
                "non_field_errors" if raw_key == api_settings.NON_FIELD_ERRORS_KEY else str(raw_key)
            )
            full_key = f"{prefix}.{key}" if prefix else key
            _flatten_validation_detail(value, full_key, fields)
        return fields

    if isinstance(detail, list):
        messages = [str(item) for item in detail if not isinstance(item, dict | list)]
        nested = [item for item in detail if isinstance(item, dict | list)]
        bucket = prefix or "non_field_errors"
        if messages:
            fields.setdefault(bucket, []).extend(messages)
        for item in nested:
            _flatten_validation_detail(item, bucket, fields)
        return fields

    bucket = prefix or "non_field_errors"
    fields.setdefault(bucket, []).append(str(detail))
    return fields


def _resolve_domain_status(exc: DomainError) -> int:
    """Resolve HTTP status for a DomainError subclass via STATUS_BY_EXCEPTION."""
    return next(
        (STATUS_BY_EXCEPTION[cls] for cls in type(exc).__mro__ if cls in STATUS_BY_EXCEPTION),
        status.HTTP_400_BAD_REQUEST,
    )


def api_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    """Map domain exceptions and DRF exceptions into the JSON error envelope."""
    if isinstance(exc, DomainError):
        fields = exc.fields if isinstance(exc, DomainValidationError) else None
        return _build_error_response(
            _resolve_domain_status(exc),
            exc.code,
            exc.message,
            fields=fields,
        )

    if isinstance(exc, ValidationError):
        fields = _flatten_validation_detail(exc.detail)
        return _build_error_response(
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            "Invalid input.",
            fields=fields,
        )

    for exc_types, http_status, code, message in STATIC_ERROR_SPECS:
        if isinstance(exc, exc_types):
            return _build_error_response(http_status, code, message)

    response = drf_default_exception_handler(exc, context)
    if response is None:
        return None
    return _build_error_response(
        response.status_code,
        "error",
        str(response.data),
    )


def json_server_error(request: HttpRequest) -> HttpResponse:
    """Return a generic 500 JSON envelope for /api/* paths without tracebacks."""
    if request.path.startswith("/api/"):
        return JsonResponse(
            {"error": {"code": "server_error", "message": "Something went wrong."}},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    return server_error(request)

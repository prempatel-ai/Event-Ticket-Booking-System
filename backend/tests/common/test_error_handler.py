"""Tests for the unified JSON error envelope, exception handler, 404, and 500 responses."""

import pytest
from django.test import RequestFactory
from rest_framework.exceptions import Throttled, ValidationError

from apps.common.error_handler import (
    _flatten_validation_detail,
    api_exception_handler,
    json_server_error,
)
from apps.common.exceptions import (
    BookingAlreadyCancelled,
    BookingNotFound,
    DomainError,
    EventAlreadyStarted,
    EventHasBookings,
    EventImageNotFound,
    EventNotFound,
    EventPerformerNotFound,
    InvalidCredentials,
    NotBookingOwner,
    NotEnoughSeats,
)

DOMAIN_ERROR_CASES: list[tuple[type[DomainError], int, str]] = [
    (InvalidCredentials, 401, "invalid_credentials"),
    (NotBookingOwner, 403, "permission_denied"),
    (EventNotFound, 404, "not_found"),
    (EventImageNotFound, 404, "not_found"),
    (EventPerformerNotFound, 404, "not_found"),
    (BookingNotFound, 404, "not_found"),
    (NotEnoughSeats, 409, "not_enough_seats"),
    (EventAlreadyStarted, 409, "event_started"),
    (BookingAlreadyCancelled, 409, "already_cancelled"),
    (EventHasBookings, 409, "event_has_bookings"),
]


def _assert_error_envelope(response, expected_status: int, expected_code: str) -> dict:
    """Assert standard JSON error envelope fields and return the inner error dict."""
    assert response.status_code == expected_status
    assert response["Content-Type"].startswith("application/json")
    payload = response.json()
    assert set(payload.keys()) == {"error"}
    error = payload["error"]
    assert error["code"] == expected_code
    assert isinstance(error["message"], str) and error["message"]
    return error


@pytest.mark.parametrize("method", ["get", "post", "delete"])
@pytest.mark.parametrize("debug_flag", [True, False])
def test_unknown_api_route_returns_404_envelope(
    api_client,
    settings,
    method: str,
    debug_flag: bool,
) -> None:
    """Unknown /api/* routes return the 404 JSON envelope under DEBUG True and False."""
    settings.DEBUG = debug_flag
    response = getattr(api_client, method)("/api/nope")
    error = _assert_error_envelope(response, 404, "not_found")
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_method_not_allowed_returns_405_envelope(api_client) -> None:
    """Wrong HTTP method returns 405 method_not_allowed envelope."""
    response = api_client.post("/api/test/only-get")
    error = _assert_error_envelope(response, 405, "method_not_allowed")
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_unauthenticated_request_returns_401_not_authenticated_envelope(api_client) -> None:
    """Missing credentials return 401 with code not_authenticated."""
    response = api_client.get("/api/test/protected")
    error = _assert_error_envelope(response, 401, "not_authenticated")
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_invalid_bearer_token_returns_401_invalid_token_envelope(api_client) -> None:
    """Malformed or invalid bearer tokens return 401 with code invalid_token."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer not-a-valid-jwt")
    response = api_client.get("/api/test/protected")
    error = _assert_error_envelope(response, 401, "invalid_token")
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_validation_error_envelope_has_fields(api_client) -> None:
    """Field validation errors return 400 validation_error with error.fields."""
    response = api_client.post("/api/test/validation", data={}, format="json")
    error = _assert_error_envelope(response, 400, "validation_error")
    assert "name" in error["fields"]
    assert isinstance(error["fields"]["name"], list)
    assert all(isinstance(msg, str) for msg in error["fields"]["name"])


@pytest.mark.urls("tests.support.urls")
def test_non_field_validation_error_uses_non_field_errors_key(api_client) -> None:
    """Non-field validation errors are placed under fields.non_field_errors."""
    response = api_client.post(
        "/api/test/validation",
        data={"name": "Rock Night", "count": 2, "confirm_count": 3},
        format="json",
    )
    error = _assert_error_envelope(response, 400, "validation_error")
    assert "non_field_errors" in error["fields"]
    assert "Count values must match." in error["fields"]["non_field_errors"]


@pytest.mark.urls("tests.support.urls")
def test_malformed_json_body_returns_400_envelope(api_client) -> None:
    """Malformed JSON request body returns 400 validation_error with clear message."""
    response = api_client.post(
        "/api/test/json-only",
        data="{not-json",
        content_type="application/json",
    )
    error = _assert_error_envelope(response, 400, "validation_error")
    assert error["message"] == "Malformed JSON body."


@pytest.mark.urls("tests.support.urls")
def test_wrong_content_type_returns_400_envelope(api_client) -> None:
    """Non-JSON content type returns 400 validation_error with clear message."""
    response = api_client.post(
        "/api/test/json-only",
        data="name=rock",
        content_type="text/plain",
    )
    error = _assert_error_envelope(response, 400, "validation_error")
    assert error["message"] == "Unsupported content type. Use application/json."


@pytest.mark.urls("tests.support.urls")
@pytest.mark.parametrize(("exc_cls", "expected_status", "expected_code"), DOMAIN_ERROR_CASES)
def test_each_domain_error_maps_to_expected_status_and_code(
    api_client,
    exc_cls: type[DomainError],
    expected_status: int,
    expected_code: str,
) -> None:
    """Each DomainError maps to its documented HTTP status and error code."""
    response = api_client.get(f"/api/test/raise/{exc_cls.__name__}")
    error = _assert_error_envelope(response, expected_status, expected_code)
    assert error["message"] == exc_cls.default_message
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_custom_domain_error_message_is_returned(api_client) -> None:
    """Custom message passed to a DomainError overrides default_message in response."""
    response = api_client.get("/api/test/raise/NotEnoughSeats?message=Only+2+seats+left.")
    error = _assert_error_envelope(response, 409, "not_enough_seats")
    assert error["message"] == "Only 2 seats left."


@pytest.mark.urls("tests.support.urls")
def test_unhandled_exception_returns_500_server_error_without_traceback(
    api_client_no_raise,
) -> None:
    """Unhandled exceptions on /api/* return generic 500 JSON without tracebacks."""
    response = api_client_no_raise.get("/api/test/boom")
    error = _assert_error_envelope(response, 500, "server_error")
    assert error["message"] == "Something went wrong."
    assert "fields" not in error
    raw_body = response.content.decode("utf-8")
    assert "Traceback" not in raw_body
    assert "internal secret boom" not in raw_body


@pytest.mark.urls("tests.support.urls")
def test_error_envelope_has_no_fields_key_for_non_validation_errors(api_client) -> None:
    """Non-validation errors omit the fields key from the error payload."""
    response = api_client.get("/api/test/raise/EventNotFound")
    error = _assert_error_envelope(response, 404, "not_found")
    assert "fields" not in error


@pytest.mark.urls("tests.support.urls")
def test_domain_validation_error_maps_to_400_with_fields_in_envelope(api_client) -> None:
    """DomainValidationError maps to 400 validation_error including its fields map."""
    response = api_client.get("/api/test/raise-validation?with_fields=true")
    error = _assert_error_envelope(response, 400, "validation_error")
    assert error["message"] == "Invalid input."
    assert error["fields"] == {"code": ["An event with this code already exists."]}


@pytest.mark.urls("tests.support.urls")
def test_domain_validation_error_without_fields_has_empty_fields_object(api_client) -> None:
    """DomainValidationError without fields still emits an empty fields dict."""
    response = api_client.get("/api/test/raise-validation")
    error = _assert_error_envelope(response, 400, "validation_error")
    assert error["message"] == "Invalid input."
    assert error["fields"] == {}


def test_flatten_validation_detail_handles_nested_lists_and_scalars() -> None:
    """_flatten_validation_detail flattens dicts nested inside lists and scalar details."""
    nested = _flatten_validation_detail({"items": [{"code": ["Taken."]}]})
    assert nested == {"items.code": ["Taken."]}

    scalar = _flatten_validation_detail("Direct detail.", prefix="custom")
    assert scalar == {"custom": ["Direct detail."]}

    exc_resp = api_exception_handler(ValidationError({"items": [{"name": ["Bad."]}]}), {})
    assert exc_resp is not None
    assert exc_resp.status_code == 400
    assert exc_resp.data["error"]["fields"] == {"items.name": ["Bad."]}


def test_unlisted_drf_exception_maps_to_error_envelope() -> None:
    """DRF exceptions outside ValidationError/STATIC_ERROR_SPECS map cleanly to code 'error'."""
    resp = api_exception_handler(Throttled(wait=60), {})
    assert resp is not None
    assert resp.status_code == 429
    assert resp.data["error"]["code"] == "error"


def test_json_server_error_uses_django_handler_outside_api(rf: RequestFactory) -> None:
    """Non-/api/ paths fall through to Django's default 500 server_error handler."""
    response = json_server_error(rf.get("/admin/boom"))
    assert response.status_code == 500
    assert "application/json" not in response.get("Content-Type", "")

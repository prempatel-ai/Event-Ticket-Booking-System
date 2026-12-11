"""Tests for POST /api/auth/refresh and JWT error handling on protected routes."""

from datetime import UTC, datetime, timedelta

import pytest
from django.conf import settings
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from tests.factories import make_user

REFRESH_URL = "/api/auth/refresh"
PROTECTED_URL = "/api/test/protected"


@pytest.mark.django_db
def test_refresh_returns_new_access_token(api_client, user) -> None:
    """Valid refresh token returns 200 with a working access token."""
    refresh = RefreshToken.for_user(user)
    response = api_client.post(
        REFRESH_URL,
        data={"refresh": str(refresh)},
        format="json",
    )

    assert response.status_code == 200
    access = response.json()["access"]
    assert isinstance(access, str) and access


@pytest.mark.django_db
def test_refresh_response_contains_only_access(api_client, user) -> None:
    """Refresh does not rotate refresh tokens and returns only access."""
    assert settings.SIMPLE_JWT.get("ROTATE_REFRESH_TOKENS", False) is False
    refresh = RefreshToken.for_user(user)
    response = api_client.post(
        REFRESH_URL,
        data={"refresh": str(refresh)},
        format="json",
    )

    assert response.status_code == 200
    assert set(response.json().keys()) == {"access"}


@pytest.mark.django_db
def test_refresh_with_invalid_token_returns_401_invalid_token(api_client) -> None:
    """Malformed or forged refresh token returns 401 invalid_token."""
    response = api_client.post(
        REFRESH_URL,
        data={"refresh": "not-a-valid-refresh-token"},
        format="json",
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_refresh_with_access_token_instead_of_refresh_returns_401_invalid_token(
    api_client,
    user,
) -> None:
    """Passing an access token to /api/auth/refresh returns 401 invalid_token."""
    access = AccessToken.for_user(user)
    response = api_client.post(
        REFRESH_URL,
        data={"refresh": str(access)},
        format="json",
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_refresh_missing_field_returns_400(api_client) -> None:
    """Missing refresh field returns 400 validation_error with fields.refresh."""
    response = api_client.post(REFRESH_URL, data={}, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "refresh" in error["fields"]


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_expired_access_token_on_protected_route_returns_401_invalid_token(
    api_client,
    user,
) -> None:
    """Expired access token on a protected endpoint returns 401 invalid_token."""
    token = AccessToken.for_user(user)
    token.set_exp(
        from_time=datetime(2020, 1, 1, tzinfo=UTC),
        lifetime=timedelta(seconds=1),
    )

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_malformed_bearer_header_returns_401_invalid_token(api_client) -> None:
    """Malformed Bearer token returns 401 invalid_token."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer malformed.jwt.token")
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_missing_authorization_header_returns_401_not_authenticated(api_client) -> None:
    """Protected endpoint without Authorization header returns 401 not_authenticated."""
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_token_for_deleted_user_returns_401(api_client) -> None:
    """Token belonging to a deleted user is rejected with 401 invalid_token."""
    temp_user = make_user(email="gone@example.com")
    token = str(AccessToken.for_user(temp_user))
    temp_user.delete()

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_token_for_deactivated_user_returns_401(api_client, user) -> None:
    """Token belonging to a deactivated user is rejected with 401 invalid_token."""
    token = str(AccessToken.for_user(user))
    user.is_active = False
    user.save(update_fields=["is_active"])

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
@pytest.mark.urls("tests.support.urls")
def test_refresh_token_cannot_authenticate_protected_endpoint(api_client, user) -> None:
    """Refresh token supplied as Bearer token cannot access protected routes."""
    refresh = RefreshToken.for_user(user)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh}")
    response = api_client.get(PROTECTED_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_token_endpoints_use_error_envelope(api_client) -> None:
    """Errors from /api/auth/refresh conform strictly to the JSON error envelope."""
    response = api_client.post(REFRESH_URL, data={"refresh": "bad"}, format="json")

    assert response.status_code == 401
    payload = response.json()
    assert set(payload.keys()) == {"error"}
    assert set(payload["error"].keys()) == {"code", "message"}

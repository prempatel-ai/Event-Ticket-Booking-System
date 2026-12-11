"""Tests for POST /api/auth/login."""

import pytest
from django.test import override_settings

from tests.factories import make_admin, make_user

LOGIN_URL = "/api/auth/login"


@pytest.mark.django_db
def test_login_returns_200_with_user_and_tokens(api_client) -> None:
    """Valid credentials return 200 with user payload, access, and refresh tokens."""
    user = make_user(email="ada@example.com", password="S3curePass!2027", name="Ada")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 200
    data = response.json()
    assert set(data.keys()) == {"user", "access", "refresh"}
    assert data["user"] == {
        "id": user.id,
        "name": "Ada",
        "email": "ada@example.com",
        "is_staff": False,
    }
    assert isinstance(data["access"], str) and data["access"]
    assert isinstance(data["refresh"], str) and data["refresh"]


@pytest.mark.django_db
def test_login_email_is_case_insensitive_and_trimmed(api_client) -> None:
    """Login strips whitespace and matches email case-insensitively."""
    make_user(email="ada@example.com", password="S3curePass!2027", name="Ada")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "  ADA@Example.COM ", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == "ada@example.com"


@pytest.mark.django_db
def test_login_wrong_password_returns_401_invalid_credentials(api_client) -> None:
    """Wrong password returns 401 with code invalid_credentials."""
    make_user(email="ada@example.com", password="S3curePass!2027")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "WrongPassword!"},
        format="json",
    )

    assert response.status_code == 401
    error = response.json()["error"]
    assert error["code"] == "invalid_credentials"


@pytest.mark.django_db
def test_login_unknown_email_returns_401_same_message_as_wrong_password(api_client) -> None:
    """Unknown email and wrong password return identical code and message."""
    make_user(email="ada@example.com", password="S3curePass!2027")

    wrong_pw = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "WrongPassword!"},
        format="json",
    )
    unknown = api_client.post(
        LOGIN_URL,
        data={"email": "nobody@example.com", "password": "WrongPassword!"},
        format="json",
    )

    assert wrong_pw.status_code == 401
    assert unknown.status_code == 401
    assert unknown.json()["error"] == wrong_pw.json()["error"]


@pytest.mark.django_db
def test_login_inactive_user_returns_401_invalid_credentials(api_client) -> None:
    """Inactive user cannot log in and receives 401 invalid_credentials."""
    user = make_user(email="inactive@example.com", password="S3curePass!2027")
    user.is_active = False
    user.save(update_fields=["is_active"])

    response = api_client.post(
        LOGIN_URL,
        data={"email": "inactive@example.com", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


@pytest.mark.django_db
@pytest.mark.parametrize("missing_field", ["email", "password"])
def test_login_missing_fields_return_400(api_client, missing_field: str) -> None:
    """Missing email or password returns 400 validation_error."""
    payload = {"email": "ada@example.com", "password": "S3curePass!2027"}
    payload.pop(missing_field)

    response = api_client.post(LOGIN_URL, data=payload, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert missing_field in error["fields"]


@pytest.mark.django_db
def test_login_invalid_email_format_returns_400(api_client) -> None:
    """Invalid email format on login returns 400 under fields.email."""
    response = api_client.post(
        LOGIN_URL,
        data={"email": "not-an-email", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 400
    assert "email" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_login_response_user_has_is_staff_true_for_staff(api_client) -> None:
    """Staff user login response reflects is_staff=True."""
    make_admin(email="admin@example.com", password="S3curePass!2027", name="Admin")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "admin@example.com", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["user"]["is_staff"] is True


@pytest.mark.django_db
def test_login_response_never_contains_password(api_client) -> None:
    """Login response never exposes password strings."""
    make_user(email="ada@example.com", password="S3curePass!2027")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 200
    raw = response.content.decode("utf-8")
    assert "password" not in raw
    assert "S3curePass!2027" not in raw


@pytest.mark.django_db
def test_login_access_token_works_on_protected_endpoint(api_client) -> None:
    """Access token issued on login authenticates a protected route."""
    make_user(email="ada@example.com", password="S3curePass!2027")
    login_resp = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "S3curePass!2027"},
        format="json",
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    with override_settings(ROOT_URLCONF="tests.support.urls"):
        protected_resp = api_client.get("/api/test/protected")

    assert protected_resp.status_code == 200
    assert protected_resp.json() == {"ok": True}


@pytest.mark.django_db
def test_login_ignores_invalid_authorization_header(api_client) -> None:
    """Public login ignores a malformed or stale Authorization header."""
    make_user(email="ada@example.com", password="S3curePass!2027")
    api_client.credentials(HTTP_AUTHORIZATION="Bearer invalid.token.here")
    response = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "S3curePass!2027"},
        format="json",
    )

    assert response.status_code == 200


@pytest.mark.django_db
def test_login_error_responses_use_error_envelope(api_client) -> None:
    """Login 400 and 401 errors adhere to the JSON error envelope."""
    bad_input = api_client.post(LOGIN_URL, data={}, format="json")
    assert bad_input.status_code == 400
    assert set(bad_input.json().keys()) == {"error"}

    bad_creds = api_client.post(
        LOGIN_URL,
        data={"email": "ada@example.com", "password": "wrong"},
        format="json",
    )
    assert bad_creds.status_code == 401
    assert set(bad_creds.json().keys()) == {"error"}
    assert "fields" not in bad_creds.json()["error"]

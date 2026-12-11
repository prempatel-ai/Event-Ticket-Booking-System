"""Tests for POST /api/auth/register."""

from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import override_settings

from tests.factories import make_user

User = get_user_model()

REGISTER_URL = "/api/auth/register"

VALID_PAYLOAD = {
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "password": "S3curePass!2027",
}


@pytest.mark.django_db
def test_register_returns_201_with_user_and_tokens(api_client) -> None:
    """POST /api/auth/register creates user and returns user, access, and refresh."""
    response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")

    assert response.status_code == 201
    data = response.json()
    assert set(data.keys()) == {"user", "access", "refresh"}
    assert set(data["user"].keys()) == {"id", "name", "email", "is_staff"}
    assert data["user"]["name"] == "Ada Lovelace"
    assert data["user"]["email"] == "ada@example.com"
    assert data["user"]["is_staff"] is False
    assert isinstance(data["access"], str) and data["access"]
    assert isinstance(data["refresh"], str) and data["refresh"]


@pytest.mark.django_db
def test_register_response_never_contains_password(api_client) -> None:
    """Registration response must never expose the plaintext or hashed password."""
    response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")

    assert response.status_code == 201
    raw = response.content.decode("utf-8")
    assert "password" not in raw
    assert VALID_PAYLOAD["password"] not in raw


@pytest.mark.django_db
def test_register_normalizes_email_in_response_and_db(api_client) -> None:
    """Registration strips and lowercases email before saving and returning."""
    payload = {**VALID_PAYLOAD, "email": "  Ada.Lovelace@Example.COM "}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 201
    assert response.json()["user"]["email"] == "ada.lovelace@example.com"
    assert User.objects.filter(email="ada.lovelace@example.com").exists()


@pytest.mark.django_db
def test_register_duplicate_email_case_insensitive_returns_400_fields_email(api_client) -> None:
    """Registering an email differing only by case returns 400 with fields.email."""
    make_user(email="ada@example.com")
    payload = {**VALID_PAYLOAD, "email": "ADA@EXAMPLE.COM"}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "email" in error["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "weak_password",
    [
        "short1!",
        "password",
        "123456789",
        "adalovelace12",
    ],
)
def test_register_weak_password_returns_400_fields_password(
    api_client,
    weak_password: str,
) -> None:
    """Django password validators reject weak passwords under fields.password."""
    payload = {**VALID_PAYLOAD, "password": weak_password}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "password" in error["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("missing_field", ["name", "email", "password"])
def test_register_each_missing_field_returns_400(api_client, missing_field: str) -> None:
    """Omitting any required registration field returns 400 validation_error."""
    payload = {k: v for k, v in VALID_PAYLOAD.items() if k != missing_field}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert missing_field in error["fields"]


@pytest.mark.django_db
def test_register_invalid_email_format_returns_400(api_client) -> None:
    """Malformed email address returns 400 under fields.email."""
    payload = {**VALID_PAYLOAD, "email": "not-an-email"}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    assert "email" in response.json()["error"]["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("blank_name", ["", "   "])
def test_register_blank_or_whitespace_name_returns_400(
    api_client,
    blank_name: str,
) -> None:
    """Blank or whitespace-only name is rejected with 400."""
    payload = {**VALID_PAYLOAD, "name": blank_name}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    assert "name" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_register_name_over_150_chars_returns_400(api_client) -> None:
    """Name longer than 150 characters is rejected with 400."""
    payload = {**VALID_PAYLOAD, "name": "A" * 151}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 400
    assert "name" in response.json()["error"]["fields"]


@pytest.mark.django_db
def test_register_ignores_is_staff_and_is_superuser_in_payload(api_client) -> None:
    """Privilege flags in registration payload are ignored and user is normal."""
    payload = {**VALID_PAYLOAD, "is_staff": True, "is_superuser": True}
    response = api_client.post(REGISTER_URL, data=payload, format="json")

    assert response.status_code == 201
    user = User.objects.get(email="ada@example.com")
    assert user.is_staff is False
    assert user.is_superuser is False


@pytest.mark.django_db
def test_register_works_without_auth_header(api_client) -> None:
    """Registration is public and succeeds without Authorization header."""
    response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")
    assert response.status_code == 201


@pytest.mark.django_db
def test_register_ignores_invalid_authorization_header(api_client) -> None:
    """Public registration ignores malformed or stale Authorization headers."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer completely.invalid.jwt")
    response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")
    assert response.status_code == 201


@pytest.mark.django_db
def test_register_integrity_error_race_returns_400_not_500(api_client) -> None:
    """Unique IntegrityError during concurrent registration maps to 400 fields.email."""
    with patch(
        "apps.accounts.models.UserManager.create_user",
        side_effect=IntegrityError("duplicate key"),
    ):
        response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")

    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "email" in error["fields"]


@pytest.mark.django_db
def test_issued_access_token_authenticates_protected_endpoint(api_client) -> None:
    """Access token returned by register authenticates a protected route."""
    reg_response = api_client.post(REGISTER_URL, data=VALID_PAYLOAD, format="json")
    assert reg_response.status_code == 201
    access_token = reg_response.json()["access"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
    with override_settings(ROOT_URLCONF="tests.support.urls"):
        protected_response = api_client.get("/api/test/protected")

    assert protected_response.status_code == 200
    assert protected_response.json() == {"ok": True}


@pytest.mark.django_db
def test_register_error_responses_use_error_envelope(api_client) -> None:
    """Registration validation failures adhere strictly to the error envelope."""
    response = api_client.post(REGISTER_URL, data={}, format="json")

    assert response.status_code == 400
    payload = response.json()
    assert set(payload.keys()) == {"error"}
    assert set(payload["error"].keys()) == {"code", "message", "fields"}


@pytest.mark.django_db
def test_register_get_returns_405_envelope(api_client) -> None:
    """GET on /api/auth/register returns 405 method_not_allowed envelope."""
    response = api_client.get(REGISTER_URL)

    assert response.status_code == 405
    error = response.json()["error"]
    assert error["code"] == "method_not_allowed"
    assert "fields" not in error

"""Tests for Google sign-in service (authenticate_google) and POST /api/auth/google."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from django.db import connections

from apps.accounts.google import GoogleIdentity
from apps.accounts.models import User
from apps.accounts.services import authenticate_credentials, authenticate_google
from apps.common.exceptions import (
    GoogleUnavailable,
    InvalidCredentials,
    InvalidGoogleToken,
)
from tests.factories import make_admin, make_user


class FakeVerifier:
    """In-memory GoogleTokenVerifier stub for service and API tests."""

    def __init__(self, identity: GoogleIdentity | Exception) -> None:
        """Store either a GoogleIdentity to return or an exception to raise."""
        self._result = identity

    def verify(self, _id_token: str) -> GoogleIdentity:
        """Return configured identity or raise configured exception."""
        if isinstance(self._result, Exception):
            raise self._result
        return self._result


@pytest.mark.django_db
def test_existing_user_is_returned_without_creating() -> None:
    """Existing user matching verified email is returned without creating a duplicate."""
    existing = make_user(email="asha@example.com", name="Asha")
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-1", email="asha@example.com", email_verified=True, name="Asha G")
    )
    user, created = authenticate_google(verifier, "tok")
    assert user.id == existing.id
    assert created is False
    assert User.objects.count() == 1


@pytest.mark.django_db
def test_email_match_is_case_insensitive() -> None:
    """Google email differing by case matches existing lowercase user."""
    existing = make_user(email="asha@example.com")
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-1", email="Asha@EXAMPLE.com", email_verified=True, name="Asha")
    )
    user, created = authenticate_google(verifier, "tok")
    assert user.id == existing.id
    assert created is False


@pytest.mark.django_db
def test_new_user_is_created_with_name_and_unusable_password() -> None:
    """New Google user gets normalized email, token name, and unusable password."""
    verifier = FakeVerifier(
        GoogleIdentity(
            sub="sub-2", email="NewUser@Example.com", email_verified=True, name="New User"
        )
    )
    user, created = authenticate_google(verifier, "tok")
    assert created is True
    assert user.email == "newuser@example.com"
    assert user.name == "New User"
    assert not user.has_usable_password()


@pytest.mark.django_db
def test_new_user_is_never_staff() -> None:
    """Google sign-in never creates a staff or superuser account."""
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-3", email="regular@example.com", email_verified=True, name="Reg")
    )
    user, _ = authenticate_google(verifier, "tok")
    assert user.is_staff is False
    assert user.is_superuser is False


@pytest.mark.django_db
def test_existing_staff_user_keeps_is_staff_and_can_login() -> None:
    """Existing staff user retains is_staff=True when signing in via Google."""
    admin = make_admin(email="boss@example.com")
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-4", email="boss@example.com", email_verified=True, name="Boss")
    )
    user, created = authenticate_google(verifier, "tok")
    assert created is False
    assert user.id == admin.id
    assert user.is_staff is True


@pytest.mark.django_db
def test_inactive_user_rejected_with_invalid_credentials() -> None:
    """Inactive user matching Google email raises InvalidCredentials."""
    inactive = make_user(email="off@example.com")
    inactive.is_active = False
    inactive.save(update_fields=["is_active"])
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-5", email="off@example.com", email_verified=True, name="Off")
    )
    with pytest.raises(InvalidCredentials):
        authenticate_google(verifier, "tok")


@pytest.mark.django_db
def test_long_names_are_truncated_to_150() -> None:
    """Display names longer than 150 characters are truncated cleanly."""
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-6", email="long@example.com", email_verified=True, name="A" * 200)
    )
    user, _ = authenticate_google(verifier, "tok")
    assert len(user.name) == 150


@pytest.mark.django_db
def test_missing_name_falls_back_to_email_local_part() -> None:
    """Empty Google name falls back to the email local part."""
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-7", email="maya.patel@example.com", email_verified=True, name="   ")
    )
    user, _ = authenticate_google(verifier, "tok")
    assert user.name == "maya.patel"


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_first_logins_create_exactly_one_user() -> None:
    """10 concurrent first-time Google logins for the same email create one user row."""
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-8", email="race@example.com", email_verified=True, name="Race")
    )

    def _run():
        try:
            return authenticate_google(verifier, "tok")[0].id
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=10) as pool:
        ids = list(pool.map(lambda _: _run(), range(10)))

    assert len(set(ids)) == 1
    assert User.objects.filter(email="race@example.com").count() == 1


@pytest.mark.django_db
def test_password_login_fails_for_google_created_user() -> None:
    """Google-created account cannot authenticate with empty or guessed password."""
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-9", email="nopw@example.com", email_verified=True, name="NoPw")
    )
    authenticate_google(verifier, "tok")
    with pytest.raises(InvalidCredentials):
        authenticate_credentials("nopw@example.com", "")


@pytest.mark.django_db
def test_password_account_is_linked_by_verified_email() -> None:
    """Password-registered user can also sign in with Google for the same verified email."""
    pw_user = make_user(email="linked@example.com", password="Password123!")
    verifier = FakeVerifier(
        GoogleIdentity(sub="sub-10", email="linked@example.com", email_verified=True, name="Linked")
    )
    user, created = authenticate_google(verifier, "tok")
    assert created is False
    assert user.id == pw_user.id


@pytest.mark.django_db
def test_google_api_returns_200_with_user_and_tokens(api_client, monkeypatch, settings) -> None:
    """POST /api/auth/google returns 200 with user, access, and refresh tokens."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    monkeypatch.setattr(
        "apps.accounts.views.get_google_verifier",
        lambda: FakeVerifier(
            GoogleIdentity(
                sub="sub-api", email="api@example.com", email_verified=True, name="Api User"
            )
        ),
    )
    res = api_client.post("/api/auth/google", {"id_token": "valid-google-token"}, format="json")
    assert res.status_code == 200
    body = res.json()
    assert set(body.keys()) == {"user", "access", "refresh"}
    assert body["user"]["email"] == "api@example.com"
    assert "password" not in body["user"]
    assert "valid-google-token" not in str(body)


@pytest.mark.django_db
def test_google_tokens_work_on_protected_endpoint(api_client, monkeypatch, settings) -> None:
    """Access token issued by POST /api/auth/google authenticates protected views."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    monkeypatch.setattr(
        "apps.accounts.views.get_google_verifier",
        lambda: FakeVerifier(
            GoogleIdentity(sub="sub-prot", email="prot@example.com", email_verified=True, name="P")
        ),
    )
    res = api_client.post("/api/auth/google", {"id_token": "tok"}, format="json")
    access = res.json()["access"]
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    protected = api_client.get("/api/bookings/me")
    assert protected.status_code == 200


@pytest.mark.django_db
def test_not_configured_returns_503_envelope(api_client, settings) -> None:
    """Missing GOOGLE_CLIENT_ID returns 503 google_not_configured envelope."""
    settings.GOOGLE_CLIENT_ID = ""
    res = api_client.post("/api/auth/google", {"id_token": "tok"}, format="json")
    assert res.status_code == 503
    assert res.json()["error"]["code"] == "google_not_configured"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"id_token": ""},
        {"id_token": "   "},
        {"id_token": 123},
        {"id_token": None},
        {"id_token": "x" * 4097},
    ],
)
def test_bad_id_token_payloads_return_400_fields_id_token(api_client, settings, payload) -> None:
    """Missing, blank, non-string, null, and oversized id_token payloads return 400."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    res = api_client.post("/api/auth/google", payload, format="json")
    assert res.status_code == 400
    assert "id_token" in res.json()["error"]["fields"]


@pytest.mark.django_db
def test_invalid_token_returns_401_invalid_google_token(api_client, monkeypatch, settings) -> None:
    """InvalidGoogleToken maps to 401 invalid_google_token envelope."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    monkeypatch.setattr(
        "apps.accounts.views.get_google_verifier",
        lambda: FakeVerifier(InvalidGoogleToken()),
    )
    res = api_client.post("/api/auth/google", {"id_token": "bad"}, format="json")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "invalid_google_token"


@pytest.mark.django_db
def test_google_unavailable_returns_503(api_client, monkeypatch, settings) -> None:
    """GoogleUnavailable maps to 503 google_unavailable envelope."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    monkeypatch.setattr(
        "apps.accounts.views.get_google_verifier",
        lambda: FakeVerifier(GoogleUnavailable()),
    )
    res = api_client.post("/api/auth/google", {"id_token": "tok"}, format="json")
    assert res.status_code == 503
    assert res.json()["error"]["code"] == "google_unavailable"


@pytest.mark.django_db
def test_google_ignores_invalid_authorization_header(api_client, monkeypatch, settings) -> None:
    """Public POST /api/auth/google ignores garbage Bearer headers."""
    settings.GOOGLE_CLIENT_ID = "client-1"
    monkeypatch.setattr(
        "apps.accounts.views.get_google_verifier",
        lambda: FakeVerifier(
            GoogleIdentity(sub="sub-hdr", email="hdr@example.com", email_verified=True, name="Hdr")
        ),
    )
    api_client.credentials(HTTP_AUTHORIZATION="Bearer garbage.token")
    res = api_client.post("/api/auth/google", {"id_token": "tok"}, format="json")
    assert res.status_code == 200


@pytest.mark.django_db
def test_google_get_returns_405_envelope(api_client) -> None:
    """GET /api/auth/google returns 405 method_not_allowed envelope."""
    res = api_client.get("/api/auth/google")
    assert res.status_code == 405
    assert res.json()["error"]["code"] == "method_not_allowed"

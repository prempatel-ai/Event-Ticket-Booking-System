"""CORS integration tests verifying Vercel-ready origin and preflight headers."""

import pytest
from django.test import Client, override_settings

ALLOWED_ORIGIN = "https://shop.example.test"
DISALLOWED_ORIGIN = "https://evil.example.test"


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_allowed_origin_gets_access_control_allow_origin_header() -> None:
    """Requests from a configured origin receive Access-Control-Allow-Origin."""
    response = Client().get("/api/events", HTTP_ORIGIN=ALLOWED_ORIGIN)
    assert response.status_code == 200
    assert response["Access-Control-Allow-Origin"] == ALLOWED_ORIGIN


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_disallowed_origin_gets_no_cors_header() -> None:
    """Requests from an unlisted origin receive no Access-Control-Allow-Origin header."""
    response = Client().get("/api/events", HTTP_ORIGIN=DISALLOWED_ORIGIN)
    assert "Access-Control-Allow-Origin" not in response


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_preflight_for_authorization_and_content_type_headers_is_allowed() -> None:
    """CORS preflight allows Authorization and Content-Type request headers."""
    response = Client().options(
        "/api/events",
        HTTP_ORIGIN=ALLOWED_ORIGIN,
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
        HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization, content-type",
    )
    assert response.status_code == 200
    assert response["Access-Control-Allow-Origin"] == ALLOWED_ORIGIN
    allow_headers = {h.strip().lower() for h in response["Access-Control-Allow-Headers"].split(",")}
    assert "authorization" in allow_headers
    assert "content-type" in allow_headers


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_preflight_allows_get_post_put_delete_methods() -> None:
    """CORS preflight exposes GET, POST, PUT, and DELETE in Allow-Methods."""
    response = Client().options(
        "/api/events",
        HTTP_ORIGIN=ALLOWED_ORIGIN,
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="PUT",
    )
    assert response.status_code == 200
    allow_methods = {m.strip().upper() for m in response["Access-Control-Allow-Methods"].split(",")}
    assert {"GET", "POST", "PUT", "DELETE"}.issubset(allow_methods)


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_response_varies_on_origin() -> None:
    """CORS responses include Origin in the Vary header for safe caching."""
    response = Client().get("/api/events", HTTP_ORIGIN=ALLOWED_ORIGIN)
    vary_tokens = {v.strip().lower() for v in response.get("Vary", "").split(",")}
    assert "origin" in vary_tokens


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_credentials_are_not_allowed() -> None:
    """Bearer-token auth does not enable Access-Control-Allow-Credentials."""
    response = Client().get("/api/events", HTTP_ORIGIN=ALLOWED_ORIGIN)
    assert "Access-Control-Allow-Credentials" not in response


@pytest.mark.django_db
@override_settings(CORS_ALLOWED_ORIGINS=[ALLOWED_ORIGIN])
def test_public_event_list_is_readable_from_allowed_origin_without_token() -> None:
    """Public GET /api/events succeeds from allowed browser origin with no JWT."""
    response = Client().get("/api/events", HTTP_ORIGIN=ALLOWED_ORIGIN)
    assert response.status_code == 200
    assert response.json() == []
    assert response["Access-Control-Allow-Origin"] == ALLOWED_ORIGIN

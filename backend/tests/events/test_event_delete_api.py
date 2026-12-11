"""Tests for DELETE /api/events/{id}."""

import pytest

from apps.events.models import Event
from tests.factories import make_event


def _detail_url(event_id: int | str) -> str:
    """Return the /api/events/{id} URL for the given identifier."""
    return f"/api/events/{event_id}"


@pytest.mark.django_db
def test_anonymous_401(api_client) -> None:
    """Unauthenticated DELETE returns 401 not_authenticated."""
    event = make_event()
    response = api_client.delete(_detail_url(event.id))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_regular_user_403(auth_client) -> None:
    """Non-staff user receives 403 permission_denied."""
    event = make_event()
    response = auth_client.delete(_detail_url(event.id))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"
    assert Event.objects.filter(pk=event.id).exists()


@pytest.mark.django_db
def test_regular_user_unknown_id_gets_403(auth_client) -> None:
    """Non-staff users receive 403 on unknown ids instead of 404."""
    response = auth_client.delete(_detail_url(999_999))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "permission_denied"


@pytest.mark.django_db
def test_admin_204_with_empty_body(admin_client) -> None:
    """Authenticated staff admin deletes event with 204 and empty body."""
    event = make_event()
    response = admin_client.delete(_detail_url(event.id))
    assert response.status_code == 204
    assert response.content == b""


@pytest.mark.django_db
def test_event_no_longer_listed_or_in_db(admin_client) -> None:
    """Deleted event disappears from DB and from GET /api/events."""
    event = make_event(code="GONE-1")
    response = admin_client.delete(_detail_url(event.id))
    assert response.status_code == 204
    assert not Event.objects.filter(pk=event.id).exists()
    list_res = admin_client.get("/api/events")
    assert all(item["id"] != event.id for item in list_res.json())


@pytest.mark.django_db
def test_second_delete_returns_404_envelope(admin_client) -> None:
    """Deleting the same event a second time returns 404 not_found envelope."""
    event = make_event()
    assert admin_client.delete(_detail_url(event.id)).status_code == 204
    second = admin_client.delete(_detail_url(event.id))
    assert second.status_code == 404
    assert second.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_unknown_id_404_envelope(admin_client) -> None:
    """Deleting an unknown id returns 404 not_found envelope."""
    response = admin_client.delete(_detail_url(999_999))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_huge_id_returns_404_not_500(admin_client) -> None:
    """Ids exceeding 64-bit PostgreSQL integer range return 404 cleanly."""
    huge_id = 99_999_999_999_999_999_999_999
    response = admin_client.delete(_detail_url(huge_id))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_other_events_unaffected(admin_client) -> None:
    """Deleting one event leaves all other event rows intact."""
    victim = make_event(code="DEL-ME")
    survivor = make_event(code="KEEP-ME")
    assert admin_client.delete(_detail_url(victim.id)).status_code == 204
    assert Event.objects.filter(pk=survivor.id).exists()

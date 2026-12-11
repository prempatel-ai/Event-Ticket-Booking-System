"""Tests for GET /api/events."""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import resolve

from apps.events.constants import Category
from apps.events.views import EventListView
from tests.factories import make_event, make_past_event

EVENTS_URL = "/api/events"


@pytest.mark.django_db
def test_anonymous_gets_401_not_authenticated(api_client) -> None:
    """Unauthenticated GET /api/events returns 401 not_authenticated."""
    response = api_client.get(EVENTS_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client) -> None:
    """Invalid Bearer token returns 401 invalid_token."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer bad.jwt.token")
    response = api_client.get(EVENTS_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_anonymous_with_invalid_params_gets_401_not_400(api_client) -> None:
    """Authentication runs before query parameter validation."""
    response = api_client.get(f"{EVENTS_URL}?include_past=maybe")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


@pytest.mark.django_db
def test_regular_user_gets_200(auth_client) -> None:
    """Authenticated standard users receive 200."""
    response = auth_client.get(EVENTS_URL)
    assert response.status_code == 200


@pytest.mark.django_db
def test_admin_gets_200(admin_client) -> None:
    """Authenticated staff users receive 200."""
    response = admin_client.get(EVENTS_URL)
    assert response.status_code == 200


@pytest.mark.django_db
def test_returns_only_upcoming_by_default(auth_client, fixed_clock) -> None:
    """Default GET /api/events returns upcoming events and omits started ones."""
    make_past_event(code="PAST-1")
    upcoming = make_event(code="UP-1", starts_at=fixed_clock.now() + timedelta(days=1))

    response = auth_client.get(EVENTS_URL)
    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == [upcoming.code]


@pytest.mark.django_db
def test_event_starting_exactly_now_excluded(auth_client, fixed_clock) -> None:
    """An event starting exactly at now is excluded by default."""
    make_event(code="EXACT-NOW", starts_at=fixed_clock.now())
    response = auth_client.get(EVENTS_URL)
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_ordered_by_start_then_id(auth_client, fixed_clock) -> None:
    """Events are ordered ascending by starts_at and then by id."""
    t1 = fixed_clock.now() + timedelta(days=2)
    t2 = t1 + timedelta(hours=3)
    make_event(code="LATER", starts_at=t2)
    e1 = make_event(code="FIRST-A", starts_at=t1)
    e2 = make_event(code="FIRST-B", starts_at=t1)

    response = auth_client.get(EVENTS_URL)
    assert [item["id"] for item in response.json()] == [e1.id, e2.id, response.json()[2]["id"]]
    assert [item["code"] for item in response.json()] == ["FIRST-A", "FIRST-B", "LATER"]


@pytest.mark.django_db
def test_include_past_true_returns_started_events_with_has_started_true(
    auth_client,
    fixed_clock,
) -> None:
    """include_past=true returns past and upcoming events with accurate has_started."""
    past = make_past_event(code="PAST-1")
    future = make_event(code="FUT-1", starts_at=fixed_clock.now() + timedelta(days=1))

    response = auth_client.get(f"{EVENTS_URL}?include_past=true")
    assert response.status_code == 200
    data = response.json()
    assert [item["code"] for item in data] == [past.code, future.code]
    assert data[0]["has_started"] is True
    assert data[1]["has_started"] is False


@pytest.mark.django_db
def test_include_past_false_explicit_same_as_default(auth_client, fixed_clock) -> None:
    """Explicit include_past=false matches default upcoming-only behavior."""
    make_past_event(code="PAST-1")
    upcoming = make_event(code="UP-1", starts_at=fixed_clock.now() + timedelta(days=1))

    response = auth_client.get(f"{EVENTS_URL}?include_past=false")
    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == [upcoming.code]


@pytest.mark.django_db
def test_include_past_accepts_uppercase_TRUE(auth_client, fixed_clock) -> None:
    """include_past accepts uppercase TRUE."""
    past = make_past_event(code="PAST-1")
    response = auth_client.get(f"{EVENTS_URL}?include_past=TRUE")
    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == [past.code]


@pytest.mark.django_db
@pytest.mark.parametrize("bad_flag", ["maybe", "1", "yes"])
def test_include_past_invalid_value_returns_400_fields_include_past(
    auth_client,
    bad_flag: str,
) -> None:
    """Non-boolean include_past strings return 400 validation_error on fields.include_past."""
    response = auth_client.get(f"{EVENTS_URL}?include_past={bad_flag}")
    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "include_past" in error["fields"]


@pytest.mark.django_db
def test_blank_include_past_is_treated_as_absent(auth_client, fixed_clock) -> None:
    """Blank ?include_past= behaves identically to omitting the parameter."""
    make_past_event(code="PAST-1")
    upcoming = make_event(code="UP-1", starts_at=fixed_clock.now() + timedelta(days=1))

    response = auth_client.get(f"{EVENTS_URL}?include_past=")
    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == [upcoming.code]


@pytest.mark.django_db
def test_unknown_query_params_are_ignored(auth_client, fixed_clock) -> None:
    """Unrecognized query params are ignored without failing."""
    upcoming = make_event(code="UP-1", starts_at=fixed_clock.now() + timedelta(days=1))
    response = auth_client.get(f"{EVENTS_URL}?foo=bar&page=99")
    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == [upcoming.code]


@pytest.mark.django_db
def test_empty_result_returns_empty_array_with_200(auth_client) -> None:
    """When no events exist, endpoint returns 200 with []."""
    response = auth_client.get(EVENTS_URL)
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_response_is_plain_array_not_wrapped(auth_client, fixed_clock) -> None:
    """Response body is a plain JSON array rather than a paginated wrapper object."""
    make_event(code="UP-1", starts_at=fixed_clock.now() + timedelta(days=1))
    response = auth_client.get(EVENTS_URL)
    assert isinstance(response.json(), list)


@pytest.mark.django_db
def test_response_shape_matches_api_md_event_object(auth_client, fixed_clock) -> None:
    """Returned event dict keys, order, and types match docs/api.md section 4."""
    make_event(
        code="ROCK-2027",
        name="Rock Night",
        venue="City Arena",
        category=Category.CONCERT,
        starts_at=fixed_clock.now() + timedelta(days=2),
        ticket_price=Decimal("49.99"),
        seats_available=120,
    )
    response = auth_client.get(EVENTS_URL)
    assert response.status_code == 200
    item = response.json()[0]
    assert list(item.keys()) == [
        "id",
        "code",
        "name",
        "venue",
        "category",
        "starts_at",
        "ticket_price",
        "seats_available",
        "has_started",
        "is_sold_out",
    ]
    assert item["ticket_price"] == "49.99"
    assert item["starts_at"].endswith("Z")


@pytest.mark.django_db
def test_response_uses_injected_clock_for_has_started(auth_client, fixed_clock) -> None:
    """Advancing FixedClock updates upcoming filtering and has_started dynamically."""
    make_event(code="SOON", starts_at=fixed_clock.now() + timedelta(minutes=10))

    r1 = auth_client.get(EVENTS_URL)
    assert [item["code"] for item in r1.json()] == ["SOON"]
    assert r1.json()[0]["has_started"] is False

    fixed_clock.advance(timedelta(minutes=10))

    r2 = auth_client.get(EVENTS_URL)
    assert r2.json() == []

    r3 = auth_client.get(f"{EVENTS_URL}?include_past=true")
    assert r3.json()[0]["has_started"] is True


@pytest.mark.django_db
def test_list_runs_single_events_query(auth_client, fixed_clock) -> None:
    """GET /api/events executes exactly one SQL query against events_event."""
    for i in range(5):
        make_event(code=f"E-{i}", starts_at=fixed_clock.now() + timedelta(days=i + 1))

    with CaptureQueriesContext(connection) as ctx:
        response = auth_client.get(EVENTS_URL)

    assert response.status_code == 200
    event_queries = [q for q in ctx.captured_queries if "events_event" in q["sql"]]
    assert len(event_queries) == 1


@pytest.mark.django_db
def test_trailing_slash_returns_404_envelope(auth_client) -> None:
    """GET /api/events/ with trailing slash hits the 404 JSON catch-all."""
    response = auth_client.get("/api/events/")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_events_route_resolves_to_list_view() -> None:
    """/api/events resolves directly to EventListView."""
    match = resolve("/api/events")
    assert match.func.view_class is EventListView

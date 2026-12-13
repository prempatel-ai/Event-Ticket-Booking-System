"""Tests for GET /api/events/search."""

from datetime import UTC, datetime, timedelta, timezone
from decimal import Decimal

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import resolve
from rest_framework_simplejwt.tokens import AccessToken

from apps.events.constants import NAME_MAX_LENGTH, Category
from apps.events.views import EventSearchView
from tests.factories import make_event, make_user

SEARCH_URL = "/api/events/search"


@pytest.fixture
def search_dataset(fixed_clock):
    """Create a representative set of events for search filter tests."""
    return {
        "rock": make_event(
            code="ROC-100",
            name="100% Rock_Night",
            venue="Madison Square Garden",
            category=Category.CONCERT,
            starts_at=datetime(2027, 3, 1, 0, 0, 0, tzinfo=UTC),
            ticket_price=Decimal("50.00"),
            seats_available=100,
        ),
        "jazz": make_event(
            code="JAZ-200",
            name="Jazz Evening",
            venue="Blue Note Hall",
            category=Category.CONCERT,
            starts_at=datetime(2027, 2, 28, 23, 59, 59, tzinfo=UTC),
            ticket_price=Decimal("25.00"),
            seats_available=50,
        ),
        "conf": make_event(
            code="CON-300",
            name="PyCon Global",
            venue="Rockford Convention Center",
            category=Category.CONFERENCE,
            starts_at=datetime(2027, 3, 1, 23, 59, 59, tzinfo=UTC),
            ticket_price=Decimal("150.00"),
            seats_available=200,
        ),
        "theatre": make_event(
            code="THE-400",
            name="Free Community Play",
            venue="Civic Stage",
            category=Category.THEATRE,
            starts_at=datetime(2027, 3, 2, 0, 0, 0, tzinfo=UTC),
            ticket_price=Decimal("0.00"),
            seats_available=30,
        ),
        "sports": make_event(
            code="SPO-500",
            name="City Derby",
            venue="Olympic Arena",
            category=Category.SPORTS,
            starts_at=datetime(2027, 3, 1, 20, 0, 0, tzinfo=timezone(timedelta(hours=-5))),
            ticket_price=Decimal("75.00"),
            seats_available=80,
        ),
        "past": make_event(
            code="OLD-001",
            name="Past Rock Gala",
            venue="Madison Old Hall",
            category=Category.CONCERT,
            starts_at=datetime(2027, 1, 10, 18, 0, 0, tzinfo=UTC),
            ticket_price=Decimal("40.00"),
            seats_available=10,
        ),
    }


@pytest.mark.django_db
def test_anonymous_gets_200(api_client, search_dataset) -> None:
    """Unauthenticated GET /api/events/search returns 200 (CR-01 public browsing)."""
    response = api_client.get(SEARCH_URL)
    assert response.status_code == 200
    assert len(response.json()) == 5


@pytest.mark.django_db
def test_invalid_token_gets_401_invalid_token(api_client) -> None:
    """Invalid Bearer token returns 401 invalid_token on public search."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer bad.jwt.token")
    response = api_client.get(SEARCH_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_expired_token_on_public_search_returns_401_invalid_token(api_client) -> None:
    """Expired Bearer token returns 401 invalid_token on public search."""
    token = AccessToken.for_user(make_user())
    token.set_exp(lifetime=timedelta(seconds=-10))
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    response = api_client.get(SEARCH_URL)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


@pytest.mark.django_db
def test_anonymous_and_authenticated_responses_are_identical(
    api_client, auth_client, search_dataset
) -> None:
    """Anonymous and authenticated GET /api/events/search responses match identically."""
    anon_res = api_client.get(SEARCH_URL, {"category": Category.CONCERT})
    user_res = auth_client.get(SEARCH_URL, {"category": Category.CONCERT})
    assert anon_res.status_code == 200
    assert anon_res.json() == user_res.json()


@pytest.mark.django_db
def test_anonymous_can_use_include_past_and_all_search_filters(api_client, search_dataset) -> None:
    """Anonymous search supports include_past and every query filter."""
    response = api_client.get(
        SEARCH_URL,
        {
            "name": "rock",
            "venue": "Madison Old Hall",
            "category": Category.CONCERT,
            "date_from": "2027-01-10",
            "date_to": "2027-01-10",
            "min_price": "35.00",
            "max_price": "45.00",
            "include_past": "true",
        },
    )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["past"].id]


@pytest.mark.django_db
def test_regular_user_and_admin_get_200(auth_client, admin_client) -> None:
    """Both regular users and admins receive 200 from search."""
    assert auth_client.get(SEARCH_URL).status_code == 200
    assert admin_client.get(SEARCH_URL).status_code == 200


@pytest.mark.django_db
def test_name_contains_case_insensitive(auth_client, search_dataset) -> None:
    """Name filter matches case-insensitively on upcoming events."""
    response = auth_client.get(SEARCH_URL, {"name": "jazz"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["jazz"].id]


@pytest.mark.django_db
def test_name_is_trimmed(auth_client, search_dataset) -> None:
    """Leading and trailing whitespace on name is trimmed before matching."""
    response = auth_client.get(SEARCH_URL, {"name": "  pycon  "})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["conf"].id]


@pytest.mark.django_db
def test_venue_contains_case_insensitive(auth_client, search_dataset) -> None:
    """Venue filter matches case-insensitively on upcoming events."""
    response = auth_client.get(SEARCH_URL, {"venue": "madison"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["rock"].id]


@pytest.mark.django_db
def test_name_search_treats_percent_and_underscore_literally(auth_client, search_dataset) -> None:
    """SQL LIKE metacharacters % and _ match literally in name searches."""
    percent_res = auth_client.get(SEARCH_URL, {"name": "%"})
    underscore_res = auth_client.get(SEARCH_URL, {"name": "_"})
    assert percent_res.status_code == 200
    assert underscore_res.status_code == 200
    assert [item["id"] for item in percent_res.json()] == [search_dataset["rock"].id]
    assert [item["id"] for item in underscore_res.json()] == [search_dataset["rock"].id]


@pytest.mark.django_db
def test_name_does_not_match_code_or_venue(auth_client, search_dataset) -> None:
    """Searching by name does not match event code or venue strings."""
    assert auth_client.get(SEARCH_URL, {"name": "ROC-100"}).json() == []
    assert auth_client.get(SEARCH_URL, {"name": "Madison"}).json() == []


def test_search_route_resolves_to_search_view() -> None:
    """GET /api/events/search resolves to EventSearchView."""
    match = resolve(SEARCH_URL)
    assert match.func.view_class is EventSearchView


@pytest.mark.django_db
def test_search_trailing_slash_returns_404_envelope(auth_client) -> None:
    """Trailing slash on search hits the JSON 404 catch-all route."""
    response = auth_client.get(f"{SEARCH_URL}/")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


@pytest.mark.django_db
def test_category_exact_match(auth_client, search_dataset) -> None:
    """Category filter returns only upcoming events with matching category."""
    response = auth_client.get(SEARCH_URL, {"category": Category.CONCERT})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["jazz"].id,
        search_dataset["rock"].id,
    ]


@pytest.mark.django_db
def test_invalid_category_returns_400_fields_category(auth_client) -> None:
    """Unknown category returns 400 validation_error with fields.category."""
    response = auth_client.get(SEARCH_URL, {"category": "music"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert "category" in body["error"]["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("wrong_case", ["Concert", "Comedy", "Movie"])
def test_category_wrong_case_returns_400(auth_client, wrong_case: str) -> None:
    """Category matching is strict lowercase; uppercase/titlecase returns 400."""
    response = auth_client.get(SEARCH_URL, {"category": wrong_case})
    assert response.status_code == 400
    assert "category" in response.json()["error"]["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("target_category", ["comedy", "movie"])
def test_search_by_comedy_and_movie_category_returns_only_matching_events(
    auth_client, fixed_clock, target_category: str
) -> None:
    """Searching by comedy or movie returns only events in that category."""
    concert = make_event(code="SRCH-CON", category=Category.CONCERT)
    comedy = make_event(code="SRCH-CMD", category="comedy")
    movie = make_event(code="SRCH-MOV", category="movie")
    assert concert.id != comedy.id != movie.id

    response = auth_client.get(SEARCH_URL, {"category": target_category})
    assert response.status_code == 200
    codes = [item["code"] for item in response.json()]
    expected = ["SRCH-CMD"] if target_category == "comedy" else ["SRCH-MOV"]
    assert codes == expected


@pytest.mark.django_db
def test_date_from_is_inclusive(auth_client, search_dataset) -> None:
    """date_from includes starts_at at 00:00:00Z and excludes earlier instants."""
    response = auth_client.get(SEARCH_URL, {"date_from": "2027-03-01"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["rock"].id,
        search_dataset["conf"].id,
        search_dataset["theatre"].id,
        search_dataset["sports"].id,
    ]


@pytest.mark.django_db
def test_date_to_is_inclusive_for_whole_day(auth_client, search_dataset) -> None:
    """date_to includes 23:59:59Z on that UTC day and excludes next-day 00:00:00Z."""
    response = auth_client.get(SEARCH_URL, {"date_to": "2027-03-01"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["jazz"].id,
        search_dataset["rock"].id,
        search_dataset["conf"].id,
    ]


@pytest.mark.django_db
def test_single_day_range_when_from_equals_to(auth_client, search_dataset) -> None:
    """Setting date_from equal to date_to filters to that single UTC day."""
    response = auth_client.get(SEARCH_URL, {"date_from": "2027-03-01", "date_to": "2027-03-01"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["rock"].id,
        search_dataset["conf"].id,
    ]


@pytest.mark.django_db
def test_event_with_non_utc_offset_matched_by_its_utc_date(auth_client, search_dataset) -> None:
    """An event stored with a negative offset is matched against its UTC date."""
    response = auth_client.get(SEARCH_URL, {"date_from": "2027-03-02", "date_to": "2027-03-02"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["theatre"].id,
        search_dataset["sports"].id,
    ]


@pytest.mark.django_db
def test_extreme_dates_do_not_error(auth_client, search_dataset) -> None:
    """Minimum and maximum calendar dates do not raise overflow errors."""
    response = auth_client.get(SEARCH_URL, {"date_from": "0001-01-01", "date_to": "9999-12-31"})
    assert response.status_code == 200
    assert len(response.json()) == 5


@pytest.mark.django_db
@pytest.mark.parametrize("param", ["date_from", "date_to"])
@pytest.mark.parametrize(
    "bad_value",
    ["20270301", "2027-02-30", "2027-03-01T10:00:00Z", "01-03-2027"],
)
def test_bad_date_format_returns_400(auth_client, param: str, bad_value: str) -> None:
    """Invalid date formats return 400 validation_error on the date field."""
    response = auth_client.get(SEARCH_URL, {param: bad_value})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert param in body["error"]["fields"]


@pytest.mark.django_db
def test_min_price_inclusive(auth_client, search_dataset) -> None:
    """min_price includes events whose ticket_price equals min_price."""
    response = auth_client.get(SEARCH_URL, {"min_price": "50.00"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["rock"].id,
        search_dataset["conf"].id,
        search_dataset["sports"].id,
    ]


@pytest.mark.django_db
def test_max_price_inclusive(auth_client, search_dataset) -> None:
    """max_price includes events whose ticket_price equals max_price."""
    response = auth_client.get(SEARCH_URL, {"max_price": "50.00"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["jazz"].id,
        search_dataset["rock"].id,
        search_dataset["theatre"].id,
    ]


@pytest.mark.django_db
def test_price_range_combined(auth_client, search_dataset) -> None:
    """Combining min_price and max_price filters inclusively between both."""
    response = auth_client.get(SEARCH_URL, {"min_price": "25", "max_price": "75"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["jazz"].id,
        search_dataset["rock"].id,
        search_dataset["sports"].id,
    ]


@pytest.mark.django_db
def test_zero_price_filters_free_events(auth_client, search_dataset) -> None:
    """Zero min_price and max_price filters to free events."""
    response = auth_client.get(SEARCH_URL, {"min_price": "0", "max_price": "0"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["theatre"].id]


@pytest.mark.django_db
@pytest.mark.parametrize("param", ["min_price", "max_price"])
def test_non_numeric_price_returns_400(auth_client, param: str) -> None:
    """Non-numeric price returns 400 validation_error on that price field."""
    response = auth_client.get(SEARCH_URL, {param: "abc"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert param in body["error"]["fields"]


@pytest.mark.django_db
@pytest.mark.parametrize("param", ["min_price", "max_price"])
def test_negative_price_returns_400(auth_client, param: str) -> None:
    """Negative price returns 400 validation_error on that price field."""
    response = auth_client.get(SEARCH_URL, {param: "-1.00"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert param in body["error"]["fields"]


@pytest.mark.django_db
def test_all_filters_combined(auth_client, search_dataset) -> None:
    """All filters AND together when supplied simultaneously."""
    response = auth_client.get(
        SEARCH_URL,
        {
            "name": "rock",
            "venue": "madison",
            "category": Category.CONCERT,
            "date_from": "2027-03-01",
            "date_to": "2027-03-01",
            "min_price": "40.00",
            "max_price": "60.00",
            "include_past": "false",
        },
    )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["rock"].id]


@pytest.mark.django_db
def test_defaults_to_upcoming_only(auth_client, search_dataset) -> None:
    """Matching past events are excluded unless include_past=true."""
    response = auth_client.get(SEARCH_URL, {"venue": "Madison Old Hall"})
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_include_past_works_with_filters(auth_client, search_dataset) -> None:
    """include_past=true includes past events alongside other filters."""
    response = auth_client.get(
        SEARCH_URL,
        {"name": "rock", "include_past": "true"},
    )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [
        search_dataset["past"].id,
        search_dataset["rock"].id,
    ]
    assert response.json()[0]["has_started"] is True
    assert response.json()[1]["has_started"] is False


@pytest.mark.django_db
def test_no_params_behaves_like_list_endpoint(auth_client, search_dataset) -> None:
    """GET /api/events/search with no query params matches GET /api/events."""
    search_res = auth_client.get(SEARCH_URL)
    list_res = auth_client.get("/api/events")
    assert search_res.status_code == 200
    assert search_res.json() == list_res.json()


@pytest.mark.django_db
def test_no_match_returns_empty_array(auth_client, search_dataset) -> None:
    """A search matching no events returns 200 and an empty JSON array."""
    response = auth_client.get(SEARCH_URL, {"name": "NonexistentFestival"})
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_results_ordered_by_start_then_id(auth_client, fixed_clock) -> None:
    """Search results preserve starts_at then id tie-breaker ordering."""
    same_start = fixed_clock.now() + timedelta(days=5)
    second = make_event(code="TIE-002", venue="Tie Hall", starts_at=same_start)
    first = make_event(code="TIE-001", venue="Tie Hall", starts_at=same_start)
    later = make_event(code="TIE-003", venue="Tie Hall", starts_at=same_start + timedelta(hours=1))
    response = auth_client.get(SEARCH_URL, {"venue": "Tie Hall"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [second.id, first.id, later.id]


@pytest.mark.django_db
def test_date_from_after_date_to_returns_400_with_message(auth_client) -> None:
    """date_from after date_to fails on date_to with documented error message."""
    response = auth_client.get(SEARCH_URL, {"date_from": "2027-03-10", "date_to": "2027-03-01"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]["date_to"] == ["Must not be before date_from."]


@pytest.mark.django_db
def test_min_price_greater_than_max_price_returns_400_with_message(auth_client) -> None:
    """min_price above max_price fails on max_price with documented error message."""
    response = auth_client.get(SEARCH_URL, {"min_price": "100.00", "max_price": "20.00"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["fields"]["max_price"] == ["Must not be less than min_price."]


@pytest.mark.django_db
@pytest.mark.parametrize("param", ["name", "venue"])
def test_name_over_200_chars_returns_400(auth_client, param: str) -> None:
    """name and venue longer than 200 characters fail with 400."""
    response = auth_client.get(SEARCH_URL, {param: "a" * (NAME_MAX_LENGTH + 1)})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert param in body["error"]["fields"]


@pytest.mark.django_db
def test_include_past_invalid_returns_400(auth_client) -> None:
    """Invalid include_past value on search returns 400 fields.include_past."""
    response = auth_client.get(SEARCH_URL, {"include_past": "yes"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert "include_past" in body["error"]["fields"]


@pytest.mark.django_db
def test_multiple_invalid_params_report_all_fields(auth_client) -> None:
    """Multiple invalid search parameters report every offending field key."""
    response = auth_client.get(
        SEARCH_URL,
        {
            "category": "invalid",
            "date_from": "bad-date",
            "min_price": "-5",
            "include_past": "1",
        },
    )
    assert response.status_code == 400
    fields = response.json()["error"]["fields"]
    assert {"category", "date_from", "min_price", "include_past"} <= set(fields.keys())


@pytest.mark.django_db
def test_unknown_params_ignored(auth_client, search_dataset) -> None:
    """Unknown query params are ignored instead of failing."""
    response = auth_client.get(SEARCH_URL, {"category": Category.SPORTS, "foo": "bar"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["sports"].id]


@pytest.mark.django_db
def test_blank_params_ignored(auth_client, search_dataset) -> None:
    """Empty query params are treated as absent rather than causing validation errors."""
    response = auth_client.get(
        SEARCH_URL,
        {
            "name": "",
            "venue": "",
            "category": "",
            "date_from": "",
            "date_to": "",
            "min_price": "",
            "max_price": "",
            "include_past": "",
        },
    )
    assert response.status_code == 200
    assert len(response.json()) == 5


@pytest.mark.django_db
def test_repeated_param_uses_last_value(auth_client, search_dataset) -> None:
    """Repeated query parameter keys use the last supplied value."""
    response = auth_client.get(
        f"{SEARCH_URL}?category={Category.SPORTS}&category={Category.THEATRE}"
    )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [search_dataset["theatre"].id]


@pytest.mark.django_db
def test_sql_special_characters_in_name_are_safe(auth_client, search_dataset) -> None:
    """SQL injection payloads in text search safely return 200 with no error."""
    response = auth_client.get(SEARCH_URL, {"name": "'; DROP TABLE events_event; --"})
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.django_db
def test_response_shape_matches_event_object(auth_client, search_dataset) -> None:
    """Search items preserve the exact EventSerializer field order and formats."""
    response = auth_client.get(SEARCH_URL, {"category": Category.THEATRE})
    assert response.status_code == 200
    item = response.json()[0]
    assert list(item.keys()) == [
        "id",
        "code",
        "name",
        "description",
        "venue",
        "street_address",
        "city",
        "state",
        "category",
        "starts_at",
        "ticket_price",
        "seats_available",
        "has_started",
        "is_sold_out",
    ]
    assert item["ticket_price"] == "0.00"
    assert item["starts_at"].endswith("Z")


@pytest.mark.django_db
def test_new_fields_present_in_search_response(api_client, fixed_clock) -> None:
    """GET /api/events/search includes description, street_address, city, and state."""
    make_event(
        code="SRCH-NEW",
        name="Indie Film Night",
        description="Screening and director Q&A.",
        street_address="88 Residency Road",
        city="Bengaluru",
        state="Karnataka",
        category=Category.MOVIE,
    )
    response = api_client.get(SEARCH_URL, {"category": Category.MOVIE})
    assert response.status_code == 200
    item = response.json()[0]
    assert item["description"] == "Screening and director Q&A."
    assert item["street_address"] == "88 Residency Road"
    assert item["city"] == "Bengaluru"
    assert item["state"] == "Karnataka"


@pytest.mark.django_db
def test_search_runs_single_events_query(auth_client, search_dataset) -> None:
    """Search endpoint executes exactly one SQL query against the events table."""
    with CaptureQueriesContext(connection) as queries:
        response = auth_client.get(
            SEARCH_URL,
            {"category": Category.CONCERT, "min_price": "10", "max_price": "100"},
        )
    assert response.status_code == 200
    events_queries = [q for q in queries if "events_event" in q["sql"]]
    assert len(events_queries) == 1


@pytest.mark.django_db
def test_city_filter_is_case_insensitive_exact_match(api_client, fixed_clock) -> None:
    """city filters by case-insensitive exact match (not substring)."""
    pune = make_event(code="CITY-1", name="Show A", city="Pune")
    make_event(code="CITY-2", name="Show B", city="Pune West")
    make_event(code="CITY-3", name="Show C", city="Mumbai")

    response = api_client.get(SEARCH_URL, {"city": "  pune  "})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [pune.id]


@pytest.mark.django_db
def test_q_filter_matches_name_venue_or_city_case_insensitive(api_client, fixed_clock) -> None:
    """q matches case-insensitive substrings across name, venue, and city."""
    by_name = make_event(code="Q-1", name="Arena Rock", venue="Hall 1", city="Delhi")
    by_venue = make_event(code="Q-2", name="Jazz Night", venue="Grand Arena", city="Mumbai")
    by_city = make_event(code="Q-3", name="Tech Talk", venue="Expo", city="Arena City")
    make_event(code="Q-4", name="Other", venue="Other", city="Other")

    response = api_client.get(SEARCH_URL, {"q": "ARENA"})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [by_name.id, by_venue.id, by_city.id]


@pytest.mark.django_db
def test_city_and_q_combine_with_other_filters_single_query(api_client, fixed_clock) -> None:
    """city and q combine with category/price filters in a single SQL query."""
    match = make_event(
        code="COMB-1",
        name="Acoustic Night",
        venue="Blue Note",
        city="Bengaluru",
        category=Category.CONCERT,
        ticket_price=Decimal("40.00"),
    )
    make_event(
        code="COMB-2",
        name="Acoustic Night",
        venue="Blue Note",
        city="Pune",
        category=Category.CONCERT,
        ticket_price=Decimal("40.00"),
    )
    make_event(
        code="COMB-3",
        name="Comedy Night",
        venue="Blue Note",
        city="Bengaluru",
        category=Category.COMEDY,
        ticket_price=Decimal("40.00"),
    )

    with CaptureQueriesContext(connection) as queries:
        response = api_client.get(
            SEARCH_URL,
            {
                "city": "bengaluru",
                "q": "acoustic",
                "category": Category.CONCERT,
                "min_price": "20",
                "max_price": "50",
            },
        )
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [match.id]
    events_queries = [q for q in queries if "events_event" in q["sql"]]
    assert len(events_queries) == 1


@pytest.mark.django_db
def test_city_and_q_max_length_returns_400(api_client) -> None:
    """Overly long city (>100) or q (>200) returns 400 validation_error."""
    city_res = api_client.get(SEARCH_URL, {"city": "c" * 101})
    assert city_res.status_code == 400
    assert "city" in city_res.json()["error"]["fields"]

    q_res = api_client.get(SEARCH_URL, {"q": "q" * 201})
    assert q_res.status_code == 400
    assert "q" in q_res.json()["error"]["fields"]

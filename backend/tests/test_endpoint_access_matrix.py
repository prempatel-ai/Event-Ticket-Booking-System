"""Full API endpoint access matrix and URL-resolver completeness test."""

import re
from datetime import timedelta
from itertools import count

import pytest
from django.urls import URLPattern, URLResolver, get_resolver
from rest_framework_simplejwt.tokens import RefreshToken

from apps.events.constants import Category
from tests.factories import make_booking, make_event, make_user

_email_seq = count(1)

ACCESS_MATRIX: list[tuple[str, str, dict[str, int]]] = [
    ("POST", "/api/auth/register", {"anon": 201, "user": 201, "admin": 201}),
    ("POST", "/api/auth/login", {"anon": 200, "user": 200, "admin": 200}),
    ("POST", "/api/auth/refresh", {"anon": 200, "user": 200, "admin": 200}),
    ("GET", "/api/events", {"anon": 200, "user": 200, "admin": 200}),
    ("GET", "/api/events/search", {"anon": 200, "user": 200, "admin": 200}),
    ("POST", "/api/events", {"anon": 401, "user": 403, "admin": 201}),
    ("PUT", "/api/events/{id}", {"anon": 401, "user": 403, "admin": 200}),
    ("DELETE", "/api/events/{id}", {"anon": 401, "user": 403, "admin": 204}),
    ("POST", "/api/events/{id}/add-seats", {"anon": 401, "user": 403, "admin": 200}),
    ("POST", "/api/events/{id}/book", {"anon": 401, "user": 201, "admin": 201}),
    ("GET", "/api/bookings/me", {"anon": 401, "user": 200, "admin": 200}),
    (
        "POST",
        "/api/bookings/{id}/cancel",
        {
            "anon": 401,
            "user_owner": 200,
            "user_non_owner": 403,
            "admin_owner": 200,
            "admin_non_owner": 403,
        },
    ),
]


def _collect_api_routes(patterns, prefix: str = "") -> set[tuple[str, str]]:
    """Recursively collect all concrete `(METHOD, /api/...)` routes from URLConf."""
    discovered: set[tuple[str, str]] = set()
    for entry in patterns:
        if isinstance(entry, URLResolver):
            discovered |= _collect_api_routes(entry.url_patterns, prefix + str(entry.pattern))
            continue
        if isinstance(entry, URLPattern):
            full_route = "/" + (prefix + str(entry.pattern)).lstrip("/")
            if not full_route.startswith("/api/") or "<path:rest>" in full_route:
                continue
            normalized = re.sub(r"<[^:]+:[^>]+>", "{id}", full_route)
            view_cls = getattr(entry.callback, "view_class", None)
            if view_cls is None:
                continue
            for method in view_cls.http_method_names:
                upper = method.upper()
                if upper in {"HEAD", "OPTIONS"} or not hasattr(view_cls, method):
                    continue
                discovered.add((upper, normalized))
    return discovered


def _build_request_spec(
    method: str,
    route: str,
    role: str,
    user,
    admin_user,
    fixed_clock,
) -> tuple[str, dict | None]:
    """Construct fresh DB objects and valid request payload for a matrix case."""
    seq = next(_email_seq)
    starts_at = (fixed_clock.now() + timedelta(days=7)).isoformat().replace("+00:00", "Z")
    if route == "/api/auth/register":
        return route, {
            "name": "Matrix User",
            "email": f"matrix-reg-{seq}@example.com",
            "password": "StrongPassword!123",
        }
    if route == "/api/auth/login":
        login_user = make_user(
            email=f"matrix-login-{seq}@example.com", password="StrongPassword!123"
        )
        return route, {"email": login_user.email, "password": "StrongPassword!123"}
    if route == "/api/auth/refresh":
        token_user = make_user(email=f"matrix-refresh-{seq}@example.com")
        return route, {"refresh": str(RefreshToken.for_user(token_user))}
    if method == "POST" and route == "/api/events":
        return route, {
            "code": f"MTX-{seq}",
            "name": "Matrix Event",
            "venue": "Matrix Hall",
            "category": Category.CONCERT,
            "starts_at": starts_at,
            "ticket_price": "25.00",
            "seats_available": 50,
        }
    if route == "/api/events/{id}":
        event = make_event(code=f"MTX-EVT-{seq}")
        url = f"/api/events/{event.id}"
        if method == "PUT":
            return url, {
                "code": event.code,
                "name": "Updated Event",
                "venue": "Updated Hall",
                "category": Category.SPORTS,
                "starts_at": starts_at,
                "ticket_price": "30.00",
            }
        return url, None
    if route == "/api/events/{id}/add-seats":
        event = make_event(code=f"MTX-ADD-{seq}")
        return f"/api/events/{event.id}/add-seats", {"seats": 10}
    if route == "/api/events/{id}/book":
        event = make_event(code=f"MTX-BOOK-{seq}", seats_available=20)
        return f"/api/events/{event.id}/book", {"tickets": 2}
    if route == "/api/bookings/{id}/cancel":
        owner = admin_user if role in {"admin_owner", "user_non_owner"} else user
        booking = make_booking(user=owner, event=make_event(code=f"MTX-CAN-{seq}"))
        return f"/api/bookings/{booking.id}/cancel", None
    return route, None


def _matrix_cases() -> list[tuple[str, str, str, int]]:
    """Flatten ACCESS_MATRIX into `(method, route, role, expected_status)` cases."""
    return [
        (method, route, role, status)
        for method, route, expectations in ACCESS_MATRIX
        for role, status in expectations.items()
    ]


@pytest.mark.django_db
@pytest.mark.parametrize(("method", "route", "role", "expected_status"), _matrix_cases())
def test_endpoint_access_matrix(
    api_client,
    auth_client,
    admin_client,
    user,
    admin_user,
    fixed_clock,
    method: str,
    route: str,
    role: str,
    expected_status: int,
) -> None:
    """Every API endpoint enforces its expected access status across roles."""
    clients = {
        "anon": api_client,
        "user": auth_client,
        "admin": admin_client,
        "user_owner": auth_client,
        "user_non_owner": auth_client,
        "admin_owner": admin_client,
        "admin_non_owner": admin_client,
    }
    url, payload = _build_request_spec(method, route, role, user, admin_user, fixed_clock)
    client = clients[role]
    if payload is None:
        response = getattr(client, method.lower())(url)
    else:
        response = getattr(client, method.lower())(url, payload, format="json")
    assert response.status_code == expected_status


def test_all_api_routes_covered_by_access_matrix() -> None:
    """Resolver check fails if any new /api/* endpoint method is missing from ACCESS_MATRIX."""
    discovered = _collect_api_routes(get_resolver().url_patterns)
    covered = {(method, route) for method, route, _ in ACCESS_MATRIX}
    assert discovered == covered

    print("\n| Endpoint | anon | user | admin |")
    print("|---|---|---|---|")
    for method, route, expectations in ACCESS_MATRIX:
        if "user_owner" in expectations:
            admin_col = (
                f"{expectations['admin_owner']} (owner)"
                f" / {expectations['admin_non_owner']} (non-owner)"
            )
            user_col = (
                f"{expectations['user_owner']} (owner)"
                f" / {expectations['user_non_owner']} (non-owner)"
            )
        else:
            user_col = str(expectations["user"])
            admin_col = str(expectations["admin"])
        print(f"| `{method} {route}` | {expectations['anon']} | {user_col} | {admin_col} |")

"""Full API endpoint access matrix and URL-resolver completeness test."""

import re

import pytest
from django.urls import URLPattern, URLResolver, get_resolver

from tests.support.endpoints import ENDPOINTS, build_request_spec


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


def _matrix_cases() -> list[tuple[str, str, str, int, bool]]:
    """Flatten ENDPOINTS into `(method, route, role, expected_status, is_multipart)` cases."""
    return [
        (spec.method, spec.route, role, status, spec.is_multipart)
        for spec in ENDPOINTS
        for role, status in spec.expectations.items()
    ]


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("method", "route", "role", "expected_status", "is_multipart"),
    _matrix_cases(),
)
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
    is_multipart: bool,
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
    url, payload = build_request_spec(method, route, role, user, admin_user, fixed_clock)
    client = clients[role]
    body_format = "multipart" if is_multipart else "json"
    response = (
        getattr(client, method.lower())(url)
        if payload is None
        else getattr(client, method.lower())(url, payload, format=body_format)
    )
    assert response.status_code == expected_status


def test_all_api_routes_covered_by_access_matrix() -> None:
    """Resolver check fails if any new /api/* endpoint method is missing from ENDPOINTS."""
    discovered = _collect_api_routes(get_resolver().url_patterns)
    covered = {(spec.method, spec.route) for spec in ENDPOINTS}
    assert discovered == covered

    print("\n| Endpoint | anon | user | admin |")
    print("|---|---|---|---|")
    for spec in ENDPOINTS:
        if "user_owner" in spec.expectations:
            admin_col = (
                f"{spec.expectations['admin_owner']} (owner)"
                f" / {spec.expectations['admin_non_owner']} (non-owner)"
            )
            user_col = (
                f"{spec.expectations['user_owner']} (owner)"
                f" / {spec.expectations['user_non_owner']} (non-owner)"
            )
        else:
            user_col = str(spec.expectations["user"])
            admin_col = str(spec.expectations["admin"])
        row = (
            f"| `{spec.method} {spec.route}` | {spec.expectations['anon']}"
            f" | {user_col} | {admin_col} |"
        )
        print(row)

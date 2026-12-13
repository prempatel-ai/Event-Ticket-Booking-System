"""Robustness and no-500 fuzz sweeps across every API endpoint and input surface."""

import json
import time
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from tests.factories import make_event
from tests.support.endpoints import BODY_ENDPOINTS, ENDPOINTS, EndpointSpec, build_request_spec

ALLOWED_ERROR_CODES = {
    "validation_error",
    "not_authenticated",
    "invalid_token",
    "invalid_credentials",
    "permission_denied",
    "not_found",
    "method_not_allowed",
    "not_enough_seats",
    "event_started",
    "already_cancelled",
    "event_has_bookings",
    "server_error",
}


@dataclass(frozen=True)
class _RawJson:
    """Sentinel representing raw pre-encoded JSON literal text (for 1e309, etc.)."""

    text: str


FIELD_FUZZ_VALUES: list[Any] = [
    "",
    " ",
    "a" * 10_000,
    "\u0000",
    "a\u0000b",
    "\ud800",
    "😀",
    "مرحبا بالعالم",
    None,
    True,
    False,
    0,
    -1,
    1.5,
    _RawJson("1e309"),
    10**400,
    -(10**400),
    [],
    {},
    [[]],
    {"a": {"b": []}},
    "1e999999999",
    "-1e999999999",
    "NaN",
    "Infinity",
    "0001-01-01T00:00:00+05:00",
    "9999-12-31T23:59:59-05:00",
    "9999-12-31T23:59:59Z",
    "0001-01-01T00:00:00Z",
]

QUERY_FUZZ_VALUES: list[str] = [
    "",
    " ",
    "a" * 10_000,
    "%00",
    "a%00b",
    "%ED%A0%80",
    quote("😀"),
    quote("مرحبا بالعالم"),
    "null",
    "true",
    "false",
    "0",
    "-1",
    "1.5",
    "1e309",
    "NaN",
    "Infinity",
    "0001-01-01",
    "9999-12-31",
    "9999-12-31T23:59:59Z",
]


def assert_valid_envelope(response: Any) -> None:
    """Assert response is not 500, matches docs/api.md error envelope, and leaks no internals."""
    assert response.status_code < 500, f"Unexpected 500 body: {response.content!r}"
    if response.status_code < 400:
        return
    if response.request.get("REQUEST_METHOD") == "HEAD":
        assert response.content == b""
        return
    raw = response.content.decode("utf-8", errors="replace")
    assert "Traceback" not in raw
    assert 'File "' not in raw
    assert "backend/apps" not in raw
    assert "apps\\" not in raw
    assert "Error:" not in raw

    payload = response.json()
    assert set(payload.keys()) == {"error"}
    err = payload["error"]
    assert err["code"] in ALLOWED_ERROR_CODES
    assert isinstance(err["message"], str) and err["message"].strip() != ""
    if err["code"] == "validation_error":
        if "fields" in err:
            assert isinstance(err["fields"], dict)
            for key, messages in err["fields"].items():
                assert isinstance(key, str)
                assert isinstance(messages, list)
                assert all(isinstance(m, str) for m in messages)
    else:
        assert "fields" not in err


def _authed_no_raise_client(role: str | None, user: Any, admin_user: Any) -> APIClient:
    """Create a non-raising APIClient authenticated for `role`."""
    client = APIClient(raise_request_exception=False)
    target = {"user": user, "admin": admin_user}.get(role or "")
    if target is not None:
        token = str(AccessToken.for_user(target))
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


def _encode_body_with_fuzz(base_payload: dict[str, Any], field: str, value: Any) -> bytes:
    """Serialize payload to JSON bytes, injecting _RawJson literals verbatim if given."""
    if not isinstance(value, _RawJson):
        payload = dict(base_payload)
        payload[field] = value
        return json.dumps(payload, ensure_ascii=True).encode("utf-8")

    sentinel = "__RAW_JSON_SENTINEL__"
    payload = dict(base_payload)
    payload[field] = sentinel
    encoded = json.dumps(payload, ensure_ascii=True).replace(f'"{sentinel}"', value.text)
    return encoded.encode("utf-8")


@pytest.mark.django_db
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
@pytest.mark.parametrize("bad_raw", [b"{", b"[1,", b"\x00", b'{"a": 1} trailing'])
def test_malformed_json_returns_400_envelope(
    user, admin_user, fixed_clock, spec: EndpointSpec, bad_raw: bytes
) -> None:
    """Malformed JSON bytes return 400 validation_error envelope on every body endpoint."""
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    url, _ = build_request_spec(
        spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
    )
    response = getattr(client, spec.method.lower())(
        url, data=bad_raw, content_type="application/json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
@pytest.mark.parametrize("non_obj", [[], "x", 1, None, True])
def test_non_object_json_returns_400(
    user, admin_user, fixed_clock, spec: EndpointSpec, non_obj: Any
) -> None:
    """Non-object JSON roots return 400 validation_error envelope on every body endpoint."""
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    url, _ = build_request_spec(
        spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
    )
    response = getattr(client, spec.method.lower())(
        url, data=json.dumps(non_obj), content_type="application/json"
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
def test_empty_body_returns_400(user, admin_user, fixed_clock, spec: EndpointSpec) -> None:
    """Empty POST/PUT body returns 400 validation_error envelope."""
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    url, _ = build_request_spec(
        spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
    )
    response = getattr(client, spec.method.lower())(url, data=b"", content_type="application/json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
@pytest.mark.parametrize(
    "content_type",
    ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data"],
)
def test_wrong_content_type_returns_400_envelope(
    user, admin_user, fixed_clock, spec: EndpointSpec, content_type: str
) -> None:
    """Non-JSON Content-Types return 400 validation_error envelope."""
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    url, _ = build_request_spec(
        spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
    )
    response = getattr(client, spec.method.lower())(url, data="a=1", content_type=content_type)
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.slow
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
def test_oversized_strings_return_400_not_500(
    user, admin_user, fixed_clock, spec: EndpointSpec
) -> None:
    """1,000,000-char strings in body fields never cause 500 or hang."""
    huge = "a" * 1_000_000
    allowed_by_unbounded_field = {
        ("/api/auth/register", "password"): {201, 400},
        ("/api/auth/login", "password"): {400, 401},
        ("/api/auth/refresh", "refresh"): {400, 401},
    }
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    for field in spec.fields:
        url, base = build_request_spec(
            spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
        )
        assert base is not None
        payload = dict(base)
        payload[field] = huge
        start = time.perf_counter()
        response = getattr(client, spec.method.lower())(
            url, data=json.dumps(payload), content_type="application/json"
        )
        assert time.perf_counter() - start < 2.0
        allowed = allowed_by_unbounded_field.get((spec.route, field), {400})
        assert response.status_code in allowed
        assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.slow
def test_no_body_field_value_ever_returns_500(user, admin_user, fixed_clock) -> None:
    """Sweeping extreme/control/surrogate/overflow values across every field never returns 500."""
    for spec in BODY_ENDPOINTS:
        client = _authed_no_raise_client(spec.body_role, user, admin_user)
        for field in spec.fields:
            for value in FIELD_FUZZ_VALUES:
                url, base = build_request_spec(
                    spec.method,
                    spec.route,
                    spec.body_role or "anon",
                    user,
                    admin_user,
                    fixed_clock,
                )
                assert base is not None
                raw_bytes = _encode_body_with_fuzz(base, field, value)
                response = getattr(client, spec.method.lower())(
                    url, data=raw_bytes, content_type="application/json"
                )
                assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.slow
@pytest.mark.parametrize("spec", BODY_ENDPOINTS, ids=lambda s: f"{s.method} {s.route}")
@pytest.mark.parametrize(
    "raw_body",
    [
        b"[" * 100_000 + b"]" * 100_000,
        b'{"a":' * 100_000 + b"1" + b"}" * 100_000,
    ],
)
def test_deeply_nested_json_returns_400_not_500(
    user, admin_user, fixed_clock, spec: EndpointSpec, raw_body: bytes
) -> None:
    """100,000-level JSON nesting returns 400 cleanly instead of RecursionError 500."""
    client = _authed_no_raise_client(spec.body_role, user, admin_user)
    url, _ = build_request_spec(
        spec.method, spec.route, spec.body_role or "anon", user, admin_user, fixed_clock
    )
    start = time.perf_counter()
    response = getattr(client, spec.method.lower())(
        url, data=raw_body, content_type="application/json"
    )
    assert time.perf_counter() - start < 2.0
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert_valid_envelope(response)


@pytest.mark.django_db
@pytest.mark.slow
def test_query_params_fuzz_never_500(api_client_no_raise, fixed_clock) -> None:
    """Query parameter fuzz values (incl. %00 and invalid UTF-8 bytes) return 200 or 400."""
    make_event(code="QRY-FUZZ")
    for param in ["include_past"]:
        for raw_val in QUERY_FUZZ_VALUES:
            response = api_client_no_raise.get(f"/api/events?{param}={raw_val}")
            assert response.status_code in {200, 400}
            assert_valid_envelope(response)

    search_params = [
        "name",
        "venue",
        "city",
        "q",
        "category",
        "date_from",
        "date_to",
        "min_price",
        "max_price",
        "include_past",
    ]
    for param in search_params:
        for raw_val in QUERY_FUZZ_VALUES:
            response = api_client_no_raise.get(f"/api/events/search?{param}={raw_val}")
            assert response.status_code in {200, 400}
            assert_valid_envelope(response)


@pytest.mark.django_db
def test_path_id_fuzz_never_500(user, admin_user, fixed_clock) -> None:
    """Path ID edge cases on <int:pk> routes never produce 500."""
    path_samples = ["0", "-1", "abc", "1e3", "%00", "../", "9" * 20, "9" * 5000, "٣"]
    routes = [
        (
            "put",
            "/api/events/{id}",
            "admin",
            {
                "code": "X",
                "name": "X",
                "venue": "X",
                "category": "concert",
                "starts_at": "2027-03-01T12:00:00Z",
                "ticket_price": "10.00",
            },
        ),
        ("delete", "/api/events/{id}", "admin", None),
        ("post", "/api/events/{id}/add-seats", "admin", {"seats": 1}),
        ("post", "/api/events/{id}/book", "user", {"tickets": 1}),
        ("post", "/api/bookings/{id}/cancel", "user", None),
    ]
    for method, template, role, body in routes:
        client = _authed_no_raise_client(role, user, admin_user)
        for sample in path_samples:
            url = template.format(id=sample)
            response = (
                getattr(client, method)(url)
                if body is None
                else getattr(client, method)(url, body, format="json")
            )
            assert response.status_code in {400, 404}
            assert_valid_envelope(response)


@pytest.mark.django_db
def test_authorization_header_fuzz_never_500(api_client_no_raise, user) -> None:
    """Malformed Authorization headers on protected routes return 401 cleanly."""
    valid_token = str(AccessToken.for_user(user))
    header_values = [
        ("", {401}),
        ("Bearer", {401}),
        ("Bearer " + ("a" * 10_000), {401}),
        ("Bearer a.b.c", {401}),
        ("Basic xxx", {401}),
        ("Token xxx", {401}),
        (f"Bearer {valid_token} ", {200, 401}),
        (f"Bearer {valid_token}, Bearer bad", {401}),
    ]
    for header, expected_statuses in header_values:
        api_client_no_raise.credentials(HTTP_AUTHORIZATION=header)
        response = api_client_no_raise.get("/api/bookings/me")
        assert response.status_code in expected_statuses
        if response.status_code >= 400:
            assert response.json()["error"]["code"] in {"not_authenticated", "invalid_token"}
        assert_valid_envelope(response)


@pytest.mark.django_db
def test_unsupported_methods_never_500(api_client_no_raise, user, admin_user, fixed_clock) -> None:
    """Unsupported HTTP methods and OPTIONS/HEAD never produce 500."""
    admin_client = _authed_no_raise_client("admin", user, admin_user)
    supported_by_route: dict[str, set[str]] = {}
    for spec in ENDPOINTS:
        supported_by_route.setdefault(spec.route, set()).add(spec.method)

    all_methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]
    for route, supported in supported_by_route.items():
        url, _ = build_request_spec(
            next(iter(supported)), route, "admin", user, admin_user, fixed_clock
        )
        for method in all_methods:
            if method in supported:
                continue
            anon_res = getattr(api_client_no_raise, method.lower())(url)
            assert anon_res.status_code < 500
            assert_valid_envelope(anon_res)

            admin_res = getattr(admin_client, method.lower())(url)
            if method in {"OPTIONS", "HEAD"}:
                assert admin_res.status_code in {200, 405}
            else:
                assert admin_res.status_code == 405
                assert admin_res.json()["error"]["code"] == "method_not_allowed"
            assert_valid_envelope(admin_res)


@pytest.mark.django_db
def test_dos_style_inputs_complete_quickly(user, admin_user, fixed_clock) -> None:
    """DoS-style deep JSON and 1 MB strings fail under 2s cleanly."""
    client = _authed_no_raise_client("admin", user, admin_user)
    deep = b"[" * 100_000 + b"]" * 100_000
    t0 = time.perf_counter()
    res_deep = client.post("/api/events", data=deep, content_type="application/json")
    assert time.perf_counter() - t0 < 2.0
    assert res_deep.status_code == 400
    assert_valid_envelope(res_deep)

    t1 = time.perf_counter()
    res_big = client.post(
        "/api/events",
        data=json.dumps({"code": "A", "name": "x" * 1_000_000}),
        content_type="application/json",
    )
    assert time.perf_counter() - t1 < 2.0
    assert res_big.status_code == 400
    assert_valid_envelope(res_big)

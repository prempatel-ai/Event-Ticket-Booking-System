"""End-to-end API smoke test script for local production and deployed instances."""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

StepResult = tuple[bool, str]


def _request_json(
    base_url: str,
    method: str,
    path: str,
    body: dict[str, Any] | None = None,
    token: str | None = None,
    timeout: float = 15.0,
) -> tuple[int, Any]:
    """Send an HTTP request and return (status_code, decoded_json_or_none)."""
    url = f"{base_url.rstrip('/')}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Accept": "application/json"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        try:
            payload = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            payload = raw
        return err.code, payload


def _future_iso() -> str:
    """Return a future UTC ISO 8601 timestamp valid across wall-clock and fixed test clocks."""
    return (datetime.now(UTC) + timedelta(days=365)).strftime("%Y-%m-%dT18:00:00Z")


def step_list_events(base_url: str, state: dict[str, Any], timeout: float = 90.0) -> StepResult:
    """1. Verify GET /api/events returns 200 and a list, retrying cold starts."""
    deadline = time.monotonic() + timeout
    last_detail = "unreachable"
    while True:
        try:
            remaining = max(0.5, min(15.0, deadline - time.monotonic()))
            status, payload = _request_json(base_url, "GET", "/api/events", timeout=remaining)
            if status == 200 and isinstance(payload, list):
                state["events"] = payload
                return True, f"GET /api/events returned {len(payload)} events"
            last_detail = f"HTTP {status}"
            if status < 500:
                return False, f"Expected 200 list from /api/events, got {last_detail}"
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_detail = str(exc.reason if hasattr(exc, "reason") else exc)
        if time.monotonic() >= deadline:
            return False, f"GET /api/events failed within {timeout}s ({last_detail})"
        time.sleep(min(0.5, max(0.0, deadline - time.monotonic())))


def step_search_concerts(base_url: str, state: dict[str, Any]) -> StepResult:
    """2. Verify GET /api/events/search (category, city, q) and GET /api/events/{id} detail."""
    status, payload = _request_json(base_url, "GET", "/api/events/search?category=concert")
    if status != 200 or not isinstance(payload, list):
        return False, f"Expected 200 list, got {status}"
    if not all(item.get("category") == "concert" for item in payload):
        return False, "Non-concert returned in concert search"

    events = state.get("events", [])
    if events:
        sample = events[0]
        d_status, detail = _request_json(base_url, "GET", f"/api/events/{sample['id']}")
        if (
            d_status != 200
            or not isinstance(detail, dict)
            or not isinstance(detail.get("lineup"), list)
        ):
            return False, f"Detail endpoint failed ({d_status})"
        if sample.get("city"):
            c_status, c_payload = _request_json(
                base_url, "GET", f"/api/events/search?city={urllib.parse.quote(sample['city'])}"
            )
            if c_status != 200 or not isinstance(c_payload, list):
                return False, f"City search failed ({c_status})"
        q_status, q_payload = _request_json(
            base_url, "GET", f"/api/events/search?q={urllib.parse.quote(sample['name'][:6])}"
        )
        if q_status != 200 or not isinstance(q_payload, list):
            return False, f"Query search failed ({q_status})"

    return True, f"Search + detail returned {len(payload)} concert event(s)"


def step_anonymous_book_blocked(base_url: str, state: dict[str, Any]) -> StepResult:
    """3. Verify anonymous booking returns 401."""
    events = state.get("events", [])
    target_id = events[0]["id"] if events else 1
    status, _ = _request_json(
        base_url, "POST", f"/api/events/{target_id}/book", body={"tickets": 1}
    )
    if status != 401:
        return False, f"Expected 401 for anonymous book, got {status}"
    return True, "Anonymous POST /api/events/{id}/book returned 401"


def step_register_user(base_url: str, state: dict[str, Any]) -> StepResult:
    """4. Verify registration returns 201, tokens, and is_staff=False."""
    email = f"smoke-{uuid.uuid4().hex[:10]}@example.com"
    password = f"SmokeUser!{uuid.uuid4().hex[:8]}"
    state["user_email"] = email
    state["user_password"] = password
    status, payload = _request_json(
        base_url,
        "POST",
        "/api/auth/register",
        body={"name": "Smoke User", "email": email, "password": password},
    )
    if status != 201 or not isinstance(payload, dict):
        return False, f"Expected 201 from register, got {status}"
    user = payload.get("user", {})
    if user.get("is_staff") is not False or not payload.get("access") or not payload.get("refresh"):
        return False, "Register response missing tokens or had unexpected is_staff"
    state["user_token"] = payload["access"]
    return True, f"Registered {email} with is_staff=False"


def step_login_user(base_url: str, state: dict[str, Any]) -> StepResult:
    """5. Verify newly registered user can log in and get 200."""
    email = state.get("user_email")
    password = state.get("user_password")
    if not email or not password:
        return False, "Skipped login because user registration failed"
    status, payload = _request_json(
        base_url, "POST", "/api/auth/login", body={"email": email, "password": password}
    )
    if status != 200 or not isinstance(payload, dict) or not payload.get("access"):
        return False, f"Expected 200 with access token, got {status}"
    state["user_token"] = payload["access"]
    return True, f"Logged in {email}"


def step_book_ticket(base_url: str, state: dict[str, Any]) -> StepResult:
    """6. Pick an open event with >= 2 seats, book 1 ticket, and confirm seats decreased."""
    token = state.get("user_token")
    if not token:
        return False, "Missing user token"
    open_events = [
        ev
        for ev in state.get("events", [])
        if not ev.get("has_started") and int(ev.get("seats_available", 0)) >= 2
    ]
    if not open_events:
        return False, "No open event with >= 2 seats available"
    target = open_events[0]
    event_id = target["id"]
    orig_seats = int(target["seats_available"])
    status, payload = _request_json(
        base_url, "POST", f"/api/events/{event_id}/book", body={"tickets": 1}, token=token
    )
    if status != 201 or not isinstance(payload, dict):
        return False, f"Book expected 201, got {status}"
    ref = payload.get("reference", "")
    if not isinstance(ref, str) or not ref.startswith("EVT-") or len(ref) != 10:
        return False, f"Booking response missing valid reference ({ref!r})"
    _, refreshed = _request_json(base_url, "GET", "/api/events")
    updated = next((ev for ev in refreshed if ev["id"] == event_id), None)
    if updated is None or updated["seats_available"] != orig_seats - 1:
        return False, "Event seats did not decrease by 1"
    state["booking_id"] = payload["id"]
    state["booked_event_id"] = event_id
    state["original_seats"] = orig_seats
    return True, f"Booked 1 ticket on event {event_id}; seats {orig_seats} -> {orig_seats - 1}"


def step_verify_my_bookings(base_url: str, state: dict[str, Any]) -> StepResult:
    """7. Confirm booking appears in GET /api/bookings/me with can_cancel=True."""
    token = state.get("user_token")
    booking_id = state.get("booking_id")
    if not token or not booking_id:
        return False, "Missing user token or booking id"
    status, payload = _request_json(base_url, "GET", "/api/bookings/me", token=token)
    if status != 200 or not isinstance(payload, list):
        return False, f"Expected 200 list, got {status}"
    match = next((b for b in payload if b.get("id") == booking_id), None)
    if not match or match.get("can_cancel") is not True:
        return False, f"Booking {booking_id} not found with can_cancel=True"
    return True, f"Booking {booking_id} present in /api/bookings/me with can_cancel=True"


def step_cancel_booking(base_url: str, state: dict[str, Any]) -> StepResult:
    """8. Cancel the booking and confirm event seats return to original count."""
    token = state.get("user_token")
    booking_id = state.get("booking_id")
    event_id = state.get("booked_event_id")
    orig_seats = state.get("original_seats")
    if not token or not booking_id:
        return False, "Missing user token or booking id"
    status, _ = _request_json(base_url, "POST", f"/api/bookings/{booking_id}/cancel", token=token)
    if status != 200:
        return False, f"Expected 200 from cancel, got {status}"
    _, refreshed = _request_json(base_url, "GET", "/api/events")
    updated = next((ev for ev in refreshed if ev["id"] == event_id), None)
    if updated is None or updated["seats_available"] != orig_seats:
        return False, "Event seats were not restored after cancel"
    return True, f"Cancelled booking {booking_id}; seats restored to {orig_seats}"


def step_double_cancel_blocked(base_url: str, state: dict[str, Any]) -> StepResult:
    """9. Confirm second cancel returns 409 already_cancelled."""
    token = state.get("user_token")
    booking_id = state.get("booking_id")
    if not token or not booking_id:
        return False, "Missing user token or booking id"
    status, payload = _request_json(
        base_url, "POST", f"/api/bookings/{booking_id}/cancel", token=token
    )
    code = payload.get("error", {}).get("code") if isinstance(payload, dict) else None
    if status != 409 or code != "already_cancelled":
        return False, f"Expected 409 already_cancelled, got {status} ({code})"
    return True, "Duplicate cancel blocked with 409 already_cancelled"


def step_user_cannot_create_event(base_url: str, state: dict[str, Any]) -> StepResult:
    """10. Confirm regular user POST /api/events returns 403 permission_denied."""
    token = state.get("user_token")
    if not token:
        return False, "Missing user token"
    payload = {
        "code": f"UNAUTH-{uuid.uuid4().hex[:6].upper()}",
        "name": "Unauthorized Event",
        "venue": "No Hall",
        "category": "concert",
        "starts_at": _future_iso(),
        "ticket_price": "10.00",
        "seats_available": 10,
    }
    status, _ = _request_json(base_url, "POST", "/api/events", body=payload, token=token)
    if status != 403:
        return False, f"Expected 403 for regular user create, got {status}"
    return True, "Regular user POST /api/events returned 403"


def step_admin_login(
    base_url: str, state: dict[str, Any], admin_email: str, admin_password: str
) -> StepResult:
    """11. Verify admin credentials log in with 200 and is_staff=True."""
    status, payload = _request_json(
        base_url,
        "POST",
        "/api/auth/login",
        body={"email": admin_email, "password": admin_password},
    )
    if status != 200 or not isinstance(payload, dict):
        return False, f"Admin login failed with status {status}"
    if payload.get("user", {}).get("is_staff") is not True or not payload.get("access"):
        return False, "Admin user missing is_staff=True or access token"
    state["admin_token"] = payload["access"]
    return True, f"Admin login succeeded for {admin_email}"


def _create_temp_event_and_check_duplicate(
    base_url: str, token: str, code: str, starts_at: str
) -> tuple[int | None, str | None]:
    """Create temporary smoke event and verify duplicate code rejection."""
    body = {
        "code": code,
        "name": "Smoke Verification Event",
        "venue": "Smoke Hall",
        "category": "conference",
        "starts_at": starts_at,
        "ticket_price": "42.00",
        "seats_available": 25,
    }
    status, created = _request_json(base_url, "POST", "/api/events", body=body, token=token)
    if status != 201 or not isinstance(created, dict):
        return None, f"Admin create expected 201, got {status}"
    dup_status, dup_payload = _request_json(base_url, "POST", "/api/events", body=body, token=token)
    dup_fields = (
        dup_payload.get("error", {}).get("fields", {}) if isinstance(dup_payload, dict) else {}
    )
    if dup_status != 400 or "code" not in dup_fields:
        return None, f"Duplicate code expected 400 fields.code, got {dup_status}"
    return created["id"], None


def _update_add_seats_and_delete(
    base_url: str, token: str, event_id: int, code: str, starts_at: str
) -> StepResult:
    """Run PUT, add-seats, and DELETE checks against the temporary smoke event."""
    put_body = {
        "code": code,
        "name": "Smoke Verification Event Updated",
        "venue": "Smoke Hall",
        "category": "conference",
        "starts_at": starts_at,
        "ticket_price": "42.00",
    }
    put_status, updated = _request_json(
        base_url, "PUT", f"/api/events/{event_id}", body=put_body, token=token
    )
    if put_status != 200 or updated.get("seats_available") != 25:
        return False, f"PUT expected 200 with unchanged seats, got {put_status}"
    add_status, added = _request_json(
        base_url, "POST", f"/api/events/{event_id}/add-seats", body={"seats": 5}, token=token
    )
    if add_status != 200 or added.get("seats_available") != 30:
        return False, f"add-seats expected 200 with 30 seats, got {add_status}"
    del_status, _ = _request_json(base_url, "DELETE", f"/api/events/{event_id}", token=token)
    if del_status != 204:
        return False, f"DELETE expected 204, got {del_status}"
    return True, f"Admin CRUD + add-seats + delete succeeded for {code}"


def _verify_generated_codes(base_url: str, token: str, starts_at: str) -> str | None:
    """Create two events without code using the same name and confirm unique generated codes."""
    body = {
        "name": "Generated Code Smoke Event",
        "venue": "Smoke Hall",
        "category": "comedy",
        "starts_at": starts_at,
        "ticket_price": "499.00",
        "seats_available": 10,
    }
    created_ids: list[int] = []
    codes: list[str] = []
    try:
        for _ in range(2):
            status, payload = _request_json(base_url, "POST", "/api/events", body=body, token=token)
            if status != 201 or not isinstance(payload, dict):
                return f"Create without code expected 201, got {status}"
            created_ids.append(payload["id"])
            codes.append(payload["code"])
        if not all(code.startswith("GC-") and len(code) == 7 for code in codes):
            return f"Unexpected generated code format: {codes}"
        if codes[0] == codes[1]:
            return f"Expected distinct generated codes for same name, got {codes}"
        return None
    finally:
        for event_id in created_ids:
            _request_json(base_url, "DELETE", f"/api/events/{event_id}", token=token)


def step_admin_event_crud(base_url: str, state: dict[str, Any]) -> StepResult:
    """12. Create, reject duplicate code, update, add seats, delete, and verify generated codes."""
    token = state.get("admin_token")
    if not token:
        return False, "Missing admin token"
    code = f"SMOKE-{uuid.uuid4().hex[:6].upper()}"
    starts_at = _future_iso()
    event_id, err = _create_temp_event_and_check_duplicate(base_url, token, code, starts_at)
    if err or event_id is None:
        return False, err or "Failed to create temporary event"
    ok, detail = _update_add_seats_and_delete(base_url, token, event_id, code, starts_at)
    if not ok:
        return False, detail
    gen_err = _verify_generated_codes(base_url, token, starts_at)
    if gen_err:
        return False, gen_err
    return True, f"{detail}; generated codes verified"


def run_smoke(
    base_url: str, admin_email: str, admin_password: str, timeout: float = 90.0
) -> list[tuple[str, bool, str]]:
    """Run all 12 API smoke checks in order and return step outcomes."""
    state: dict[str, Any] = {}
    results: list[tuple[str, bool, str]] = []
    remaining_steps = [
        ("2. Search concerts", lambda: step_search_concerts(base_url, state)),
        ("3. Anonymous book rejected", lambda: step_anonymous_book_blocked(base_url, state)),
        ("4. Register user", lambda: step_register_user(base_url, state)),
        ("5. Login user", lambda: step_login_user(base_url, state)),
        ("6. Book ticket", lambda: step_book_ticket(base_url, state)),
        ("7. My bookings", lambda: step_verify_my_bookings(base_url, state)),
        ("8. Cancel booking", lambda: step_cancel_booking(base_url, state)),
        ("9. Duplicate cancel rejected", lambda: step_double_cancel_blocked(base_url, state)),
        ("10. Regular user create blocked", lambda: step_user_cannot_create_event(base_url, state)),
        ("11. Admin login", lambda: step_admin_login(base_url, state, admin_email, admin_password)),
        ("12. Admin event CRUD", lambda: step_admin_event_crud(base_url, state)),
    ]

    def _run(label: str, fn: Any) -> bool:
        try:
            ok, detail = fn()
        except Exception as exc:
            ok, detail = False, f"Unexpected error: {type(exc).__name__}"
        results.append((label, ok, detail))
        print(f"{'PASS' if ok else 'FAIL'} [{label}] {detail}")
        return ok

    if not _run("1. List events", lambda: step_list_events(base_url, state, timeout=timeout)):
        for label, _ in remaining_steps:
            results.append((label, False, "Skipped because server was unreachable"))
            print(f"FAIL [{label}] Skipped because server was unreachable")
        return results
    for label, fn in remaining_steps:
        _run(label, fn)
    return results


def main(argv: list[str] | None = None) -> int:
    """CLI entry point for API smoke testing."""
    parser = argparse.ArgumentParser(description="Run end-to-end API smoke test.")
    parser.add_argument("--base-url", default=os.environ.get("SMOKE_BASE_URL", ""))
    parser.add_argument("--admin-email", default=os.environ.get("SMOKE_ADMIN_EMAIL", ""))
    parser.add_argument("--admin-password", default=os.environ.get("SMOKE_ADMIN_PASSWORD", ""))
    parser.add_argument("--timeout", type=float, default=90.0)
    args = parser.parse_args(argv)

    if not args.base_url or not args.admin_email or not args.admin_password:
        print(
            "FAIL [args] Missing --base-url, --admin-email, or --admin-password.",
            file=sys.stderr,
        )
        return 1

    results = run_smoke(
        base_url=args.base_url,
        admin_email=args.admin_email,
        admin_password=args.admin_password,
        timeout=args.timeout,
    )
    passed = sum(1 for _, ok, _ in results if ok)
    total = len(results)
    print(f"{passed}/{total} steps passed")
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(main())

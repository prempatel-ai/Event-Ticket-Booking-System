"""Thread-safe helpers for parallel PostgreSQL concurrency tests."""

import threading
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from typing import Any

from django.db import connection, connections
from django.db.models import Sum
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.common.exceptions import DomainError
from apps.events.models import Event
from tests.factories import make_user

MAX_PARALLEL_TASKS = 60


@dataclass(frozen=True)
class Outcome:
    """Captured result or failure of one concurrent worker invocation."""

    ok: bool
    value: Any = None
    code: str | None = None
    status: int | None = None
    unexpected: BaseException | None = None


def run_in_parallel(
    tasks: Sequence[Callable[[], Any]],
    timeout: float = 30.0,
) -> list[Outcome]:
    """Run callables simultaneously across real OS threads and PostgreSQL connections."""
    if len(tasks) > MAX_PARALLEL_TASKS:
        raise ValueError(f"At most {MAX_PARALLEL_TASKS} parallel tasks are allowed.")
    if not tasks:
        return []

    barrier = threading.Barrier(len(tasks))

    def _worker(task: Callable[[], Any]) -> Outcome:
        try:
            with connection.cursor() as cursor:
                cursor.execute("SET lock_timeout = '10s'")
            barrier.wait(timeout=timeout)
            result = task()
            if isinstance(result, Outcome):
                return result
            return Outcome(ok=True, value=result)
        except DomainError as exc:
            return Outcome(ok=False, code=exc.code)
        except Exception as exc:  # noqa: BLE001
            return Outcome(ok=False, unexpected=exc)
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=len(tasks)) as pool:
        futures = [pool.submit(_worker, task) for task in tasks]
        return [future.result(timeout=timeout + 10.0) for future in futures]


def assert_no_unexpected(outcomes: Sequence[Outcome]) -> None:
    """Fail with details if any concurrent worker raised an unexpected exception."""
    errors = [repr(o.unexpected) for o in outcomes if o.unexpected is not None]
    assert not errors, f"Unexpected worker exceptions: {errors}"


def assert_seat_invariant(event_id: int, initial_seats: int, added_seats: int = 0) -> None:
    """Verify event seats remain non-negative and match initial + added - confirmed."""
    event = Event.objects.get(pk=event_id)
    confirmed_tickets = (
        Booking.objects.filter(event_id=event_id, status=Status.CONFIRMED).aggregate(
            total=Sum("tickets")
        )["total"]
        or 0
    )
    assert event.seats_available >= 0, f"Negative seats detected: {event.seats_available}"
    expected_total = initial_seats + added_seats
    actual_total = event.seats_available + confirmed_tickets
    assert actual_total == expected_total, (
        f"Seat invariant violated: seats({event.seats_available}) + "
        f"confirmed({confirmed_tickets}) = {actual_total} != {expected_total}"
    )


def api_request(method: str, user: Any, path: str, body: Any = None) -> tuple[int, Any]:
    """Send an HTTP request with a fresh APIClient + Bearer token and return (status, json)."""
    client = APIClient()
    if user is not None:
        token = str(AccessToken.for_user(user))
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    caller = getattr(client, method.lower())
    response = caller(path) if body is None else caller(path, body, format="json")
    if not response.content:
        return response.status_code, ""
    try:
        payload = response.json()
    except (ValueError, TypeError):
        payload = response.content.decode("utf-8", errors="replace")
    return response.status_code, payload


def api_post(user: Any, path: str, body: Any = None) -> tuple[int, Any]:
    """Send an authenticated POST request with a fresh APIClient and return (status, json)."""
    return api_request("post", user, path, body if body is not None else {})


def api_put(user: Any, path: str, body: Any) -> tuple[int, Any]:
    """Send an authenticated PUT request with a fresh APIClient and return (status, json)."""
    return api_request("put", user, path, body)


def api_delete(user: Any, path: str) -> tuple[int, Any]:
    """Send an authenticated DELETE request with a fresh APIClient and return (status, body)."""
    return api_request("delete", user, path)


def make_users(n: int) -> list[Any]:
    """Create `n` standard users sequentially before launching worker threads."""
    return [make_user(password=None) for _ in range(n)]

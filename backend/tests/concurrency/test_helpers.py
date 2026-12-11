"""Tests for parallel concurrency test helpers."""

import threading
import time

import pytest
from django.db import connection, connections

from apps.common.exceptions import NotEnoughSeats
from tests.concurrency.helpers import (
    Outcome,
    assert_no_unexpected,
    assert_seat_invariant,
    run_in_parallel,
)
from tests.factories import make_booking, make_event, make_user


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_run_in_parallel_returns_results_in_submission_order() -> None:
    """run_in_parallel preserves the caller's task submission order in Outcomes."""
    tasks = [lambda idx=i: idx * 10 for i in range(8)]
    outcomes = run_in_parallel(tasks)
    assert len(outcomes) == 8
    assert all(isinstance(o, Outcome) and o.ok for o in outcomes)
    assert [o.value for o in outcomes] == [i * 10 for i in range(8)]


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_domain_error_becomes_outcome_with_code() -> None:
    """DomainError raised in a worker becomes Outcome(ok=False, code=exc.code)."""

    def _raise_domain() -> None:
        raise NotEnoughSeats("Only 1 left.")

    outcomes = run_in_parallel([_raise_domain, lambda: "done"])
    assert outcomes[0].ok is False
    assert outcomes[0].code == "not_enough_seats"
    assert outcomes[0].unexpected is None
    assert outcomes[1].ok is True
    assert outcomes[1].value == "done"


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_unexpected_exception_is_captured_not_raised() -> None:
    """Non-domain exceptions populate Outcome.unexpected and fail assert_no_unexpected."""

    def _boom() -> None:
        raise RuntimeError("boom in thread")

    outcomes = run_in_parallel([_boom])
    assert outcomes[0].ok is False
    assert isinstance(outcomes[0].unexpected, RuntimeError)
    with pytest.raises(AssertionError, match="boom in thread"):
        assert_no_unexpected(outcomes)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_all_tasks_start_after_the_barrier_releases() -> None:
    """Barrier synchronization releases all worker tasks nearly simultaneously."""
    timestamps: list[float] = []

    def _record(idx: int) -> float:
        ts = time.perf_counter()
        timestamps.append(ts)
        return ts

    outcomes = run_in_parallel([lambda idx=i: _record(idx) for i in range(10)])
    assert_no_unexpected(outcomes)
    starts = [o.value for o in outcomes]
    assert max(starts) - min(starts) < 1.0


def test_more_than_60_tasks_rejected() -> None:
    """Submitting more than 60 parallel tasks raises ValueError before touching DB."""
    tasks = [lambda: None for _ in range(61)]
    with pytest.raises(ValueError, match="60"):
        run_in_parallel(tasks)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_connections_are_closed_after_each_task(monkeypatch) -> None:
    """Each worker thread closes its Django DB connections before exiting."""
    closed_in_threads: list[bool] = []
    lock = threading.Lock()
    original_close_all = connections.close_all

    def _tracked_close_all() -> None:
        original_close_all()
        with lock:
            closed_in_threads.append(connection.connection is None)

    monkeypatch.setattr(connections, "close_all", _tracked_close_all)
    outcomes = run_in_parallel([lambda: None for _ in range(4)])
    assert_no_unexpected(outcomes)
    assert closed_in_threads == [True, True, True, True]


@pytest.mark.django_db(transaction=True)
def test_assert_seat_invariant_passes_and_fails_correctly(fixed_clock) -> None:
    """assert_seat_invariant passes when consistent and fails when seats drift."""
    user = make_user()
    event = make_event(seats_available=7)
    make_booking(user=user, event=event, tickets=3)
    assert_seat_invariant(event.id, initial_seats=10)

    event.seats_available = 6
    event.save(update_fields=["seats_available"])
    with pytest.raises(AssertionError):
        assert_seat_invariant(event.id, initial_seats=10)

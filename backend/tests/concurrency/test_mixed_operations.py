"""Concurrency tests for mixed operations, PUT/add-seats races, and delete vs booking."""

import random
import threading
import time
from datetime import timedelta
from decimal import Decimal

import pytest
from django.db import connection, connections, transaction
from django.db.models import F

from apps.bookings.constants import Status
from apps.bookings.models import Booking
from apps.bookings.services import BookingService, CancellationService
from apps.common.clock import get_clock
from apps.common.exceptions import EventHasBookings
from apps.events.constants import Category
from apps.events.models import Event
from apps.events.services import EventService
from tests.concurrency.helpers import (
    Outcome,
    api_delete,
    api_post,
    api_put,
    assert_no_unexpected,
    assert_seat_invariant,
    make_users,
    run_in_parallel,
)
from tests.factories import make_admin, make_booking, make_event, make_user


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
@pytest.mark.parametrize("seed", [11, 22, 33])
def test_parallel_book_cancel_and_add_seats_keep_invariant(fixed_clock, seed: int) -> None:
    """40 concurrent mixed bookings, cancels, and add-seats preserve the seat invariant."""
    rng = random.Random(seed)
    bookers = make_users(20)
    event = make_event(code=f"MIX-OPS-{seed}", seats_available=15)
    clock = get_clock()
    book_svc = BookingService(clock)
    cancel_svc = CancellationService(clock)
    event_svc = EventService()

    book_sizes = [rng.randint(1, 3) for _ in range(20)]
    cancel_users = [rng.choice(bookers) for _ in range(12)]
    add_amounts = [rng.randint(1, 5) for _ in range(8)]

    def _cancel_for(caller):
        booking = Booking.objects.filter(user=caller, event=event, status=Status.CONFIRMED).first()
        if booking is None:
            return "skipped"
        return cancel_svc.cancel(caller, booking.id)

    tasks = (
        [
            lambda u=u, t=tickets: book_svc.book(u, event.id, t)
            for u, tickets in zip(bookers, book_sizes, strict=True)
        ]
        + [lambda u=u: _cancel_for(u) for u in cancel_users]
        + [
            lambda amount=amount: ("added", amount, event_svc.add_seats(event.id, amount))
            for amount in add_amounts
        ]
    )
    rng.shuffle(tasks)

    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)
    for outcome in outcomes:
        if not outcome.ok:
            assert outcome.code in {"not_enough_seats", "already_cancelled"}

    added_seats = sum(
        o.value[1]
        for o in outcomes
        if o.ok and isinstance(o.value, tuple) and o.value[0] == "added"
    )
    assert_seat_invariant(event.id, initial_seats=15, added_seats=added_seats)


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_add_seats_accumulate_exactly(fixed_clock) -> None:
    """20 parallel service + 20 parallel API add-seats calls lose zero increments."""
    event = make_event(code="ADD-CONC", seats_available=10)
    service = EventService()
    outcomes = run_in_parallel([lambda: service.add_seats(event.id, 3) for _ in range(20)])
    assert_no_unexpected(outcomes)
    event.refresh_from_db()
    assert event.seats_available == 70

    admin = make_admin(email="add-conc-admin@example.com", password=None)
    api_outcomes = run_in_parallel(
        [
            lambda: api_post(admin, f"/api/events/{event.id}/add-seats", {"seats": 3})
            for _ in range(20)
        ]
    )
    assert_no_unexpected(api_outcomes)
    assert all(o.value[0] == 200 for o in api_outcomes)
    event.refresh_from_db()
    assert event.seats_available == 130


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_put_and_bookings_do_not_lose_seat_updates(fixed_clock) -> None:
    """30 bookings racing 10 PUT updates preserve seat decrements and price snapshots."""
    users = make_users(30)
    admin = make_admin(email="put-conc-admin@example.com", password=None)
    initial_price = Decimal("40.00")
    event = make_event(code="PUT-RACE", ticket_price=initial_price, seats_available=100)
    book_svc = BookingService(get_clock())
    starts_at = (fixed_clock.now() + timedelta(days=7)).isoformat().replace("+00:00", "Z")

    put_payloads = [
        {
            "code": "PUT-RACE",
            "name": f"Concert v{idx}",
            "venue": f"Arena {idx}",
            "category": Category.CONCERT,
            "starts_at": starts_at,
            "ticket_price": f"{50 + idx}.00",
        }
        for idx in range(10)
    ]
    valid_prices = {initial_price} | {Decimal(p["ticket_price"]) for p in put_payloads}
    valid_names = {p["name"] for p in put_payloads}

    tasks = [lambda u=u: book_svc.book(u, event.id, 1) for u in users] + [
        lambda body=body: api_put(admin, f"/api/events/{event.id}", body) for body in put_payloads
    ]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)

    booking_outcomes = outcomes[:30]
    put_outcomes = outcomes[30:]
    assert all(o.ok for o in booking_outcomes)
    assert all(o.value[0] == 200 for o in put_outcomes)
    assert_seat_invariant(event.id, initial_seats=100)

    for booking in Booking.objects.filter(event=event):
        assert booking.unit_price in valid_prices

    event.refresh_from_db()
    assert event.name in valid_names


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_delete_racing_an_uncommitted_booking_raises_event_has_bookings_not_integrity_error(
    fixed_clock,
) -> None:
    """Delete blocked by an uncommitted booking maps commit FK error to EventHasBookings."""
    user = make_user(password=None)
    event = make_event(code="DEL-RACE", seats_available=5)
    ready = threading.Event()
    release = threading.Event()
    thread_results: dict[str, Outcome] = {}

    def _booker() -> None:
        try:
            with transaction.atomic():
                Event.objects.filter(pk=event.id, seats_available__gte=1).update(
                    seats_available=F("seats_available") - 1
                )
                Booking.objects.create(
                    user=user,
                    event=event,
                    tickets=1,
                    unit_price=event.ticket_price,
                    total_price=event.ticket_price,
                    status=Status.CONFIRMED,
                    booked_at=get_clock().now(),
                    reference="EVT-RACE22",
                )
                ready.set()
                assert release.wait(timeout=10.0)
            thread_results["B"] = Outcome(ok=True)
        except Exception as exc:  # noqa: BLE001
            ready.set()
            thread_results["B"] = Outcome(ok=False, unexpected=exc)
        finally:
            connections.close_all()

    def _deleter() -> None:
        try:
            assert ready.wait(timeout=10.0)
            with connection.cursor() as cursor:
                cursor.execute("SET lock_timeout = '10s'")
            EventService().delete(event.id)
            thread_results["A"] = Outcome(ok=True)
        except EventHasBookings as exc:
            thread_results["A"] = Outcome(ok=False, code=exc.code)
        except Exception as exc:  # noqa: BLE001
            thread_results["A"] = Outcome(ok=False, unexpected=exc)
        finally:
            connections.close_all()

    thread_b = threading.Thread(target=_booker)
    thread_a = threading.Thread(target=_deleter)
    thread_b.start()
    thread_a.start()

    try:
        assert ready.wait(timeout=10.0)
        deadline = time.monotonic() + 5.0
        waiting_on_lock = False
        while time.monotonic() < deadline:
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT count(*) FROM pg_stat_activity "
                    "WHERE datname = current_database() AND wait_event_type = 'Lock'"
                )
                if cursor.fetchone()[0] >= 1:
                    waiting_on_lock = True
                    break
            time.sleep(0.02)
        assert waiting_on_lock, "Deleter thread did not reach row lock wait in time"
    finally:
        release.set()
        thread_a.join(timeout=10.0)
        thread_b.join(timeout=10.0)

    assert_no_unexpected([thread_results["B"], thread_results["A"]])
    assert thread_results["A"].ok is False
    assert thread_results["A"].code == "event_has_bookings"
    assert Event.objects.filter(pk=event.id).exists()
    assert Booking.objects.filter(event=event).count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_deletes_and_bookings_never_orphan_bookings_or_return_500(fixed_clock) -> None:
    """20 booking threads vs 5 delete threads across 5 rounds never orphan bookings or 500."""
    bookers = make_users(20)
    admin = make_admin(email="del-book-admin@example.com", password=None)

    for round_idx in range(5):
        event = make_event(code=f"DEL-BOOK-{round_idx}", seats_available=20)
        tasks = [
            lambda u=u, eid=event.id: (
                "book",
                api_post(u, f"/api/events/{eid}/book", {"tickets": 1}),
            )
            for u in bookers
        ] + [
            lambda eid=event.id: ("del", api_delete(admin, f"/api/events/{eid}")) for _ in range(5)
        ]
        outcomes = run_in_parallel(tasks)
        assert_no_unexpected(outcomes)

        for outcome in outcomes:
            kind, (status_code, _body) = outcome.value
            if kind == "book":
                assert status_code in {201, 404, 409}
            else:
                assert status_code in {204, 404, 409}

        event_exists = Event.objects.filter(pk=event.id).exists()
        booking_count = Booking.objects.filter(event_id=event.id).count()
        if not event_exists:
            assert booking_count == 0


@pytest.mark.django_db(transaction=True)
@pytest.mark.concurrency
def test_concurrent_cancel_and_delete_never_return_500(fixed_clock) -> None:
    """Delete attempts racing cancels on a booked event return 409 event_has_bookings."""
    users = make_users(5)
    admin = make_admin(email="del-can-admin@example.com", password=None)
    event = make_event(code="DEL-CAN", seats_available=10)
    bookings = [make_booking(user=u, event=event, tickets=1) for u in users]

    tasks = [
        lambda u=b.user, bid=b.id: ("cancel", api_post(u, f"/api/bookings/{bid}/cancel"))
        for b in bookings
    ] + [lambda: ("del", api_delete(admin, f"/api/events/{event.id}")) for _ in range(5)]
    outcomes = run_in_parallel(tasks)
    assert_no_unexpected(outcomes)

    for outcome in outcomes:
        kind, (status_code, body) = outcome.value
        if kind == "cancel":
            assert status_code in {200, 409}
        else:
            assert status_code == 409
            assert body["error"]["code"] == "event_has_bookings"

"""Shared endpoint registry and fresh payload builders for access matrix and robustness tests."""

from dataclasses import dataclass
from datetime import timedelta
from itertools import count
from typing import Any

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework_simplejwt.tokens import RefreshToken

from apps.events.constants import Category, PerformerRole
from tests.factories import (
    TINY_PNG,
    make_booking,
    make_event,
    make_event_image,
    make_performer,
    make_user,
)

_seq = count(1)


@dataclass(frozen=True)
class EndpointSpec:
    """Metadata describing one concrete /api/* endpoint for test matrices."""

    method: str
    route: str
    expectations: dict[str, int]
    body_role: str | None = None
    fields: tuple[str, ...] = ()
    is_multipart: bool = False


ENDPOINTS: tuple[EndpointSpec, ...] = (
    EndpointSpec(
        method="POST",
        route="/api/auth/register",
        expectations={"anon": 201, "user": 201, "admin": 201},
        body_role="anon",
        fields=("name", "email", "password"),
    ),
    EndpointSpec(
        method="POST",
        route="/api/auth/login",
        expectations={"anon": 200, "user": 200, "admin": 200},
        body_role="anon",
        fields=("email", "password"),
    ),
    EndpointSpec(
        method="POST",
        route="/api/auth/refresh",
        expectations={"anon": 200, "user": 200, "admin": 200},
        body_role="anon",
        fields=("refresh",),
    ),
    EndpointSpec(
        method="POST",
        route="/api/auth/google",
        expectations={"anon": 503, "user": 503, "admin": 503},
        body_role="anon",
        fields=("id_token",),
    ),
    EndpointSpec(
        method="GET",
        route="/api/events",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/search",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/{id}",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events",
        expectations={"anon": 401, "user": 403, "admin": 201},
        body_role="admin",
        fields=(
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
        ),
    ),
    EndpointSpec(
        method="PUT",
        route="/api/events/{id}",
        expectations={"anon": 401, "user": 403, "admin": 200},
        body_role="admin",
        fields=(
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
        ),
    ),
    EndpointSpec(
        method="DELETE",
        route="/api/events/{id}",
        expectations={"anon": 401, "user": 403, "admin": 204},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events/{id}/add-seats",
        expectations={"anon": 401, "user": 403, "admin": 200},
        body_role="admin",
        fields=("seats",),
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/{id}/images",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events/{id}/images",
        expectations={"anon": 401, "user": 403, "admin": 201},
        body_role="admin",
        is_multipart=True,
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/{id}/images/{id}",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="DELETE",
        route="/api/events/{id}/images/{id}",
        expectations={"anon": 401, "user": 403, "admin": 204},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events/{id}/images/{id}/cover",
        expectations={"anon": 401, "user": 403, "admin": 200},
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/{id}/lineup",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events/{id}/lineup",
        expectations={"anon": 401, "user": 403, "admin": 201},
        body_role="admin",
        fields=("name", "role", "short_description"),
    ),
    EndpointSpec(
        method="PUT",
        route="/api/events/{id}/lineup/{id}",
        expectations={"anon": 401, "user": 403, "admin": 200},
        body_role="admin",
        fields=("name", "role", "short_description"),
    ),
    EndpointSpec(
        method="DELETE",
        route="/api/events/{id}/lineup/{id}",
        expectations={"anon": 401, "user": 403, "admin": 204},
    ),
    EndpointSpec(
        method="GET",
        route="/api/events/{id}/lineup/{id}/photo",
        expectations={"anon": 200, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="POST",
        route="/api/events/{id}/book",
        expectations={"anon": 401, "user": 201, "admin": 201},
        body_role="user",
        fields=("tickets",),
    ),
    EndpointSpec(
        method="GET",
        route="/api/bookings/me",
        expectations={"anon": 401, "user": 200, "admin": 200},
    ),
    EndpointSpec(
        method="POST",
        route="/api/bookings/{id}/cancel",
        expectations={
            "anon": 401,
            "user_owner": 200,
            "user_non_owner": 403,
            "admin_owner": 200,
            "admin_non_owner": 403,
        },
    ),
)

BODY_ENDPOINTS: tuple[EndpointSpec, ...] = tuple(
    spec for spec in ENDPOINTS if spec.body_role is not None and not spec.is_multipart
)


def build_request_spec(
    method: str,
    route: str,
    role: str,
    user: Any,
    admin_user: Any,
    fixed_clock: Any,
) -> tuple[str, dict[str, Any] | None]:
    """Construct fresh DB fixtures and a valid request URL/body for an endpoint case."""
    seq = next(_seq)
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
        token_user = make_user(email=f"matrix-refresh-{seq}@example.com", password=None)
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
    if route == "/api/events/{id}/images":
        event = make_event(code=f"MTX-IMG-{seq}")
        url = f"/api/events/{event.id}/images"
        if method == "POST":
            return url, {"image": SimpleUploadedFile("mtx.png", TINY_PNG, "image/png")}
        return url, None
    if route == "/api/events/{id}/images/{id}":
        event = make_event(code=f"MTX-IMGD-{seq}")
        image = make_event_image(event=event, is_cover=True)
        return f"/api/events/{event.id}/images/{image.id}", None
    if route == "/api/events/{id}/images/{id}/cover":
        event = make_event(code=f"MTX-COV-{seq}")
        image = make_event_image(event=event, is_cover=True)
        return f"/api/events/{event.id}/images/{image.id}/cover", None
    if route == "/api/events/{id}/lineup":
        event = make_event(code=f"MTX-LIN-{seq}")
        url = f"/api/events/{event.id}/lineup"
        if method == "POST":
            return url, {
                "name": "Matrix Performer",
                "role": PerformerRole.HEADLINER,
                "short_description": "Performer bio",
            }
        return url, None
    if route == "/api/events/{id}/lineup/{id}":
        event = make_event(code=f"MTX-LIND-{seq}")
        perf = make_performer(event=event)
        url = f"/api/events/{event.id}/lineup/{perf.id}"
        if method == "PUT":
            return url, {
                "name": "Updated Performer",
                "role": PerformerRole.HOST,
                "short_description": "Updated bio",
            }
        return url, None
    if route == "/api/events/{id}/lineup/{id}/photo":
        event = make_event(code=f"MTX-LINP-{seq}")
        perf = make_performer(event=event, photo_bytes=TINY_PNG)
        return f"/api/events/{event.id}/lineup/{perf.id}/photo", None
    if route == "/api/events/{id}/book":
        event = make_event(code=f"MTX-BOOK-{seq}", seats_available=20)
        return f"/api/events/{event.id}/book", {"tickets": 2}
    if route == "/api/bookings/{id}/cancel":
        owner = admin_user if role in {"admin_owner", "user_non_owner"} else user
        booking = make_booking(user=owner, event=make_event(code=f"MTX-CAN-{seq}"))
        return f"/api/bookings/{booking.id}/cancel", None
    return route, None

"""Tests for custom DRF permission classes."""

from types import SimpleNamespace

from django.contrib.auth.models import AnonymousUser
from rest_framework.test import APIRequestFactory

from apps.common.permissions import IsStaffUser

factory = APIRequestFactory()


def _make_request(user: object):
    """Build a synthetic GET request attached with the given user object."""
    request = factory.get("/api/events")
    request.user = user
    return request


def test_anonymous_denied() -> None:
    """Anonymous users are denied staff permission."""
    permission = IsStaffUser()
    assert permission.has_permission(_make_request(AnonymousUser()), None) is False
    assert permission.has_permission(_make_request(None), None) is False


def test_regular_user_denied() -> None:
    """Authenticated non-staff users are denied staff permission."""
    user = SimpleNamespace(is_authenticated=True, is_active=True, is_staff=False)
    assert IsStaffUser().has_permission(_make_request(user), None) is False


def test_staff_allowed() -> None:
    """Active authenticated staff users are granted staff permission."""
    staff = SimpleNamespace(is_authenticated=True, is_active=True, is_staff=True)
    assert IsStaffUser().has_permission(_make_request(staff), None) is True


def test_inactive_staff_not_authenticated_is_denied() -> None:
    """Unauthenticated or inactive users are denied even when is_staff is True."""
    unauthenticated_staff = SimpleNamespace(is_authenticated=False, is_active=True, is_staff=True)
    inactive_staff = SimpleNamespace(is_authenticated=True, is_active=False, is_staff=True)
    permission = IsStaffUser()
    assert permission.has_permission(_make_request(unauthenticated_staff), None) is False
    assert permission.has_permission(_make_request(inactive_staff), None) is False


def test_message_is_admin_access_required() -> None:
    """IsStaffUser exposes the documented Admin access required message."""
    assert IsStaffUser().message == "Admin access required."

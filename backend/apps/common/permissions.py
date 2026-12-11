"""Custom DRF permission classes."""

from typing import Any

from rest_framework.permissions import BasePermission
from rest_framework.request import Request


class IsStaffUser(BasePermission):
    """Allow access only to active authenticated staff users."""

    message = "Admin access required."

    def has_permission(self, request: Request, view: Any) -> bool:
        """Return True when the request user is active, authenticated, and staff."""
        user = getattr(request, "user", None)
        return bool(
            user and user.is_authenticated and getattr(user, "is_active", True) and user.is_staff
        )

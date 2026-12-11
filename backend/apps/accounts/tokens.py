"""JWT token issuing helpers for authenticated user accounts."""

from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User


def issue_tokens(user: User) -> dict[str, str]:
    """Generate a SimpleJWT access and refresh token pair for the given user."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }

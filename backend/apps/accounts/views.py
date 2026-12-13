"""HTTP views for user registration and authentication."""

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.google import GoogleTokenVerifier, JwtGoogleVerifier
from apps.accounts.models import User
from apps.accounts.serializers import (
    GoogleLoginSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
)
from apps.accounts.services import authenticate_credentials, authenticate_google, register_user
from apps.accounts.tokens import issue_tokens
from apps.common.clock import get_clock
from apps.common.exceptions import GoogleNotConfigured


def get_google_verifier() -> GoogleTokenVerifier:
    """Build a JwtGoogleVerifier for the configured GOOGLE_CLIENT_ID and active clock."""
    client_id = settings.GOOGLE_CLIENT_ID
    if not client_id:
        raise GoogleNotConfigured()
    return JwtGoogleVerifier(client_id=client_id, clock=get_clock())


def auth_response(user: User, http_status: int) -> Response:
    """Build the unified `{user, access, refresh}` JSON response."""
    return Response(
        {
            "user": UserSerializer(user).data,
            **issue_tokens(user),
        },
        status=http_status,
    )


class RegisterView(APIView):
    """Public endpoint to create a new normal user and issue JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def post(self, request: Request) -> Response:
        """Validate registration input, persist user, and return user + tokens."""
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = register_user(**serializer.validated_data)
        return auth_response(user, status.HTTP_201_CREATED)


class LoginView(APIView):
    """Public endpoint to authenticate credentials and issue JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def post(self, request: Request) -> Response:
        """Validate credentials and return user payload + JWT token pair."""
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate_credentials(**serializer.validated_data)
        return auth_response(user, status.HTTP_200_OK)


class RefreshView(TokenRefreshView):
    """Public endpoint to exchange a valid refresh token for a new access token."""

    permission_classes = [AllowAny]
    authentication_classes: list = []


class GoogleLoginView(APIView):
    """Public endpoint to verify a Google ID token and issue JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def post(self, request: Request) -> Response:
        """Verify Google ID token, resolve or create user, and return user + JWT tokens."""
        if not settings.GOOGLE_CLIENT_ID:
            raise GoogleNotConfigured()
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user, _ = authenticate_google(get_google_verifier(), serializer.validated_data["id_token"])
        return auth_response(user, status.HTTP_200_OK)

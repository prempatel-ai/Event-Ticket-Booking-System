"""HTTP views for user registration and authentication."""

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.serializers import RegisterSerializer, UserSerializer
from apps.accounts.services import register_user
from apps.accounts.tokens import issue_tokens


class RegisterView(APIView):
    """Public endpoint to create a new normal user and issue JWT tokens."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def post(self, request: Request) -> Response:
        """Validate registration input, persist user, and return user + tokens."""
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = register_user(**serializer.validated_data)
        return Response(
            {
                "user": UserSerializer(user).data,
                **issue_tokens(user),
            },
            status=status.HTTP_201_CREATED,
        )

"""Shared views for API-level routing behavior."""

from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Lightweight public health endpoint for Render probes and UptimeRobot keep-alive."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    def get(self, request: Request) -> Response:
        """Return 200 OK for GET and HEAD keep-alive pings."""
        return Response({"status": "ok"})

    head = get


class ApiNotFoundView(APIView):
    """Catch-all API view that raises DRF NotFound regardless of DEBUG setting."""

    permission_classes: list = []
    authentication_classes: list = []

    def _raise_not_found(self, request: Request, *args, **kwargs) -> Response:
        """Raise NotFound so api_exception_handler returns the 404 JSON envelope."""
        raise NotFound("Route not found.")

    get = _raise_not_found
    post = _raise_not_found
    put = _raise_not_found
    patch = _raise_not_found
    delete = _raise_not_found
    head = _raise_not_found
    options = _raise_not_found

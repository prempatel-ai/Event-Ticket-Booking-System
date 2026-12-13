"""Tests for lightweight healthcheck endpoints used by Render and UptimeRobot."""

from django.test import SimpleTestCase
from rest_framework.test import APIClient


class HealthCheckTests(SimpleTestCase):
    """Verify /, /health, and /api/health return 200 OK for GET and HEAD."""

    def test_health_endpoints_return_200_for_get_and_head(self) -> None:
        client = APIClient()
        for path in ("/", "/health", "/api/health"):
            get_res = client.get(path)
            assert get_res.status_code == 200
            assert get_res.json() == {"status": "ok"}

            head_res = client.head(path)
            assert head_res.status_code == 200

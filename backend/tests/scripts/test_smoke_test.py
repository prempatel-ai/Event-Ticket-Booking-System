"""End-to-end live-server tests for backend/scripts/smoke_test.py."""

import socket

import pytest
from django.core.management import call_command

from apps.accounts.services import ensure_admin
from apps.events.models import Event


def _seed_live_state(admin_email: str, admin_password: str) -> None:
    """Seed demo admin and demo events for live_server smoke testing."""
    ensure_admin(email=admin_email, password=admin_password, name="Smoke Admin")
    call_command("seed_demo_events")


@pytest.mark.django_db(transaction=True)
def test_smoke_script_passes_end_to_end_against_live_server(
    live_server, fixed_clock, capsys
) -> None:
    """All 12 smoke steps pass cleanly against a live Django server."""
    from scripts.smoke_test import main

    admin_email = "smoke-admin@example.com"
    admin_password = "SmokeAdminPass!2027"
    _seed_live_state(admin_email, admin_password)

    exit_code = main(
        [
            "--base-url",
            live_server.url.replace("http://localhost:", "http://127.0.0.1:"),
            "--admin-email",
            admin_email,
            "--admin-password",
            admin_password,
            "--timeout",
            "10",
        ]
    )
    captured = capsys.readouterr()
    assert exit_code == 0, captured.out + captured.err
    assert "12/12 steps passed" in captured.out
    assert "generated codes" in captured.out.lower()


@pytest.mark.django_db(transaction=True)
def test_smoke_script_returns_nonzero_when_a_step_fails(live_server, fixed_clock, capsys) -> None:
    """Wrong admin password causes admin step failure and non-zero exit code."""
    from scripts.smoke_test import main

    _seed_live_state("smoke-fail@example.com", "RealAdminPass!2027")

    exit_code = main(
        [
            "--base-url",
            live_server.url.replace("http://localhost:", "http://127.0.0.1:"),
            "--admin-email",
            "smoke-fail@example.com",
            "--admin-password",
            "WrongAdminPass!2027",
            "--timeout",
            "10",
        ]
    )
    captured = capsys.readouterr()
    assert exit_code != 0
    assert "FAIL" in captured.out


@pytest.mark.django_db(transaction=True)
def test_smoke_script_output_never_contains_passwords_or_tokens(
    live_server, fixed_clock, capsys
) -> None:
    """Smoke script output never prints passwords or JWT token prefixes."""
    from scripts.smoke_test import main

    admin_email = "smoke-redact@example.com"
    admin_password = "VeryDistinctiveAdminSecret!991"
    _seed_live_state(admin_email, admin_password)

    exit_code = main(
        [
            "--base-url",
            live_server.url.replace("http://localhost:", "http://127.0.0.1:"),
            "--admin-email",
            admin_email,
            "--admin-password",
            admin_password,
            "--timeout",
            "10",
        ]
    )
    assert exit_code == 0
    combined = capsys.readouterr().out
    assert admin_password not in combined
    assert "SmokeSecret" not in combined
    assert "eyJ" not in combined


@pytest.mark.django_db(transaction=True)
def test_smoke_script_does_not_modify_demo_events(live_server, fixed_clock) -> None:
    """Running smoke_test leaves every seeded demo event row unchanged."""
    from scripts.smoke_test import main

    admin_email = "smoke-demo@example.com"
    admin_password = "SmokeDemoPass!2027"
    _seed_live_state(admin_email, admin_password)
    before = list(
        Event.objects.order_by("code").values_list(
            "code", "name", "venue", "ticket_price", "seats_available"
        )
    )

    exit_code = main(
        [
            "--base-url",
            live_server.url.replace("http://localhost:", "http://127.0.0.1:"),
            "--admin-email",
            admin_email,
            "--admin-password",
            admin_password,
            "--timeout",
            "10",
        ]
    )
    assert exit_code == 0
    after = list(
        Event.objects.order_by("code").values_list(
            "code", "name", "venue", "ticket_price", "seats_available"
        )
    )
    assert after == before


def test_smoke_script_retries_until_timeout_on_connection_failure(capsys) -> None:
    """Unreachable server retries until --timeout expires and exits non-zero."""
    from scripts.smoke_test import main

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        unused_port = sock.getsockname()[1]

    exit_code = main(
        [
            "--base-url",
            f"http://127.0.0.1:{unused_port}",
            "--admin-email",
            "unused@example.com",
            "--admin-password",
            "UnusedPass!2027",
            "--timeout",
            "1.5",
        ]
    )
    assert exit_code != 0
    assert "FAIL" in capsys.readouterr().out

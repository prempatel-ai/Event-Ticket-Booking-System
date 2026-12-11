"""Tests for the seed_admin management command and ensure_admin service."""

from io import StringIO

import pytest
from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command

from tests.factories import make_user

User = get_user_model()


@pytest.mark.django_db
def test_creates_staff_user_from_arguments() -> None:
    """seed_admin creates a staff superuser when passed CLI arguments."""
    out = StringIO()
    call_command(
        "seed_admin",
        email="admin@example.com",
        password="AdminPass!2027",
        name="Site Admin",
        stdout=out,
    )

    admin = User.objects.get(email="admin@example.com")
    assert admin.name == "Site Admin"
    assert admin.is_staff is True
    assert admin.is_superuser is True
    assert admin.check_password("AdminPass!2027") is True
    assert "Created admin admin@example.com" in out.getvalue()


@pytest.mark.django_db
def test_reads_values_from_environment_when_arguments_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """seed_admin falls back to ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME env vars."""
    monkeypatch.setenv("ADMIN_EMAIL", "envadmin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "EnvPass!2027")
    monkeypatch.setenv("ADMIN_NAME", "Env Admin")

    call_command("seed_admin", stdout=StringIO())

    admin = User.objects.get(email="envadmin@example.com")
    assert admin.name == "Env Admin"
    assert admin.is_staff is True
    assert admin.check_password("EnvPass!2027") is True


@pytest.mark.django_db
def test_arguments_take_precedence_over_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Explicit CLI options override ADMIN_* environment variables."""
    monkeypatch.setenv("ADMIN_EMAIL", "env@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "EnvPass!2027")
    monkeypatch.setenv("ADMIN_NAME", "Env Name")

    call_command(
        "seed_admin",
        email="cli@example.com",
        password="CliPass!2027",
        name="CLI Name",
        stdout=StringIO(),
    )

    assert User.objects.filter(email="cli@example.com").exists()
    assert not User.objects.filter(email="env@example.com").exists()


@pytest.mark.django_db
def test_second_run_does_not_create_duplicate() -> None:
    """Running seed_admin twice is idempotent and updates in place."""
    out1 = StringIO()
    out2 = StringIO()
    call_command(
        "seed_admin",
        email="admin@example.com",
        password="FirstPass!2027",
        name="Admin One",
        stdout=out1,
    )
    call_command(
        "seed_admin",
        email="admin@example.com",
        password="SecondPass!2027",
        name="Admin Two",
        stdout=out2,
    )

    assert User.objects.filter(email="admin@example.com").count() == 1
    admin = User.objects.get(email="admin@example.com")
    assert admin.name == "Admin Two"
    assert admin.check_password("SecondPass!2027") is True
    assert "Updated admin admin@example.com" in out2.getvalue()


@pytest.mark.django_db
def test_existing_normal_user_is_promoted_and_password_updated() -> None:
    """Running seed_admin for an existing regular user promotes and activates it."""
    user = make_user(email="member@example.com", password="OldPass!2027", name="Member")
    user.is_active = False
    user.save(update_fields=["is_active"])

    call_command(
        "seed_admin",
        email="member@example.com",
        password="NewAdminPass!2027",
        stdout=StringIO(),
    )

    user.refresh_from_db()
    assert user.is_staff is True
    assert user.is_superuser is True
    assert user.is_active is True
    assert user.check_password("NewAdminPass!2027") is True


@pytest.mark.django_db
def test_email_is_lowercased() -> None:
    """seed_admin normalizes uppercase and padded email addresses."""
    call_command(
        "seed_admin",
        email="  ADMIN@Example.COM ",
        password="AdminPass!2027",
        stdout=StringIO(),
    )

    assert User.objects.filter(email="admin@example.com").exists()


@pytest.mark.django_db
def test_missing_email_raises_command_error_with_clear_message(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Missing email fails with CommandError mentioning both --email and ADMIN_EMAIL."""
    monkeypatch.delenv("ADMIN_EMAIL", raising=False)
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminPass!2027")

    with pytest.raises(CommandError) as exc_info:
        call_command("seed_admin", stdout=StringIO())

    msg = str(exc_info.value)
    assert "--email" in msg
    assert "ADMIN_EMAIL" in msg


@pytest.mark.django_db
def test_missing_password_raises_command_error_with_clear_message(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Missing password fails with CommandError mentioning both --password and ADMIN_PASSWORD."""
    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)

    with pytest.raises(CommandError) as exc_info:
        call_command("seed_admin", stdout=StringIO())

    msg = str(exc_info.value)
    assert "--password" in msg
    assert "ADMIN_PASSWORD" in msg


@pytest.mark.django_db
def test_output_does_not_contain_password() -> None:
    """Command output never prints the admin password."""
    out = StringIO()
    secret = "UltraSecretAdminPass!2027"
    call_command(
        "seed_admin",
        email="admin@example.com",
        password=secret,
        name="Admin",
        stdout=out,
    )

    assert secret not in out.getvalue()


@pytest.mark.django_db
def test_seeded_admin_can_login_via_api_and_is_staff_true(api_client) -> None:
    """Seeded admin can log in through POST /api/auth/login with is_staff=True."""
    call_command(
        "seed_admin",
        email="admin@example.com",
        password="AdminPass!2027",
        name="Admin",
        stdout=StringIO(),
    )

    response = api_client.post(
        "/api/auth/login",
        data={"email": "admin@example.com", "password": "AdminPass!2027"},
        format="json",
    )
    assert response.status_code == 200
    assert response.json()["user"]["is_staff"] is True


@pytest.mark.django_db
def test_ensure_admin_returns_created_flag() -> None:
    """ensure_admin returns (user, True) on create and (user, False) on update."""
    from apps.accounts.services import ensure_admin

    admin1, created1 = ensure_admin("admin@example.com", "Pass1!2027", "Admin")
    admin2, created2 = ensure_admin("ADMIN@example.com", "Pass2!2027", "Admin Updated")

    assert created1 is True
    assert created2 is False
    assert admin1.id == admin2.id
    assert admin2.name == "Admin Updated"

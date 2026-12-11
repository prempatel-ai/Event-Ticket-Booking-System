"""Static verification tests for build.sh, .gitattributes, render.yaml, and requirements.txt."""

import re
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
BUILD_SH = BACKEND_DIR / "build.sh"
GITATTRIBUTES = REPO_ROOT / ".gitattributes"
RENDER_YAML = REPO_ROOT / "render.yaml"
REQUIREMENTS = BACKEND_DIR / "requirements.txt"


def test_build_sh_has_lf_endings_and_bash_shebang() -> None:
    """build.sh uses LF line endings only and starts with the portable bash shebang."""
    raw = BUILD_SH.read_bytes()
    assert b"\r\n" not in raw
    text = raw.decode("utf-8")
    assert text.startswith("#!/usr/bin/env bash\n")


def test_build_sh_runs_commands_in_the_required_order() -> None:
    """build.sh installs deps, collects static, migrates, seeds admin, and seeds demo data."""
    text = BUILD_SH.read_bytes().decode("utf-8")
    expected_steps = [
        "pip install -r requirements.txt",
        "python manage.py collectstatic --no-input",
        "python manage.py migrate --no-input",
        "python manage.py seed_admin",
        'if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then',
        "python manage.py seed_demo_events",
    ]
    positions = [text.index(step) for step in expected_steps]
    assert positions == sorted(positions)


def test_build_sh_stops_on_first_error() -> None:
    """build.sh enables errexit so missing ADMIN_* credentials abort the build loudly."""
    text = BUILD_SH.read_bytes().decode("utf-8")
    assert "set -o errexit" in text


def test_gitattributes_forces_lf_for_shell_and_yaml() -> None:
    """Repository .gitattributes forces LF line endings for .sh, .yaml, .yml, and .py files."""
    text = GITATTRIBUTES.read_bytes().decode("utf-8")
    for rule in ("*.sh text eol=lf", "*.yaml text eol=lf", "*.yml text eol=lf", "*.py text eol=lf"):
        assert rule in text


def test_render_yaml_declares_free_web_service_and_free_database() -> None:
    """render.yaml defines one free Postgres instance and one free Python web service."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    assert b"\r\n" not in RENDER_YAML.read_bytes()
    for snippet in (
        "databases:",
        "name: tickets-db",
        "plan: free",
        "databaseName: tickets",
        "user: tickets",
        "services:",
        "type: web",
        "name: tickets-api",
        "runtime: python",
    ):
        assert snippet in text
    assert "postgresMajorVersion" not in text


def test_render_yaml_uses_root_dir_backend_and_gunicorn_start_command() -> None:
    """render.yaml configures rootDir, bash build.sh, and Gunicorn bound to $PORT."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    assert "rootDir: backend" in text
    assert "buildCommand: bash build.sh" in text
    assert (
        "startCommand: gunicorn config.wsgi:application --bind 0.0.0.0:$PORT "
        "--workers 2 --access-logfile -"
    ) in text


def test_render_yaml_generates_secret_key_and_reads_database_url_from_database() -> None:
    """render.yaml auto-generates SECRET_KEY and links DATABASE_URL from tickets-db."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    assert re.search(r"- key: SECRET_KEY\s+generateValue: true", text)
    assert re.search(
        r"- key: DATABASE_URL\s+fromDatabase:\s+name: tickets-db\s+property: connectionString",
        text,
    )


def test_render_yaml_marks_admin_credentials_as_sync_false() -> None:
    """Admin seeding credentials are prompted via sync: false in Render Dashboard."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    for key in ("ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_NAME"):
        assert re.search(rf"- key: {key}\s+sync: false", text), f"{key} missing sync: false"


def test_render_yaml_contains_no_secret_values() -> None:
    """Secret and credential keys must never have literal values committed in render.yaml."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    for key in ("SECRET_KEY", "DATABASE_URL", "ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_NAME"):
        assert not re.search(rf"- key: {key}\s+value:", text)


def test_render_yaml_has_no_health_check_path() -> None:
    """render.yaml must not declare a healthCheckPath because no health endpoint exists."""
    text = RENDER_YAML.read_bytes().decode("utf-8")
    assert "healthCheckPath" not in text


def test_requirements_contain_gunicorn_whitenoise_dj_database_url_and_psycopg() -> None:
    """Runtime requirements include all Render deployment packages."""
    lines = REQUIREMENTS.read_text(encoding="utf-8").splitlines()
    names = {line.split("==", 1)[0].strip().lower() for line in lines if line.strip()}
    for required in ("gunicorn", "whitenoise", "dj-database-url", "psycopg[binary]"):
        assert required in names


def test_requirements_are_pinned_with_exact_versions() -> None:
    """Every runtime dependency is pinned with ==."""
    lines = REQUIREMENTS.read_text(encoding="utf-8").splitlines()
    reqs = [line.strip() for line in lines if line.strip() and not line.strip().startswith("#")]
    assert reqs
    for req in reqs:
        assert "==" in req, f"Unpinned requirement: {req}"

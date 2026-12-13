"""Verify render.yaml and settings include GOOGLE_CLIENT_ID configuration."""

from pathlib import Path

from django.conf import settings


def test_render_yaml_declares_google_client_id_with_sync_false() -> None:
    """render.yaml must declare GOOGLE_CLIENT_ID with sync: false for Render dashboard entry."""
    render_path = Path(__file__).resolve().parents[2] / "render.yaml"
    text = render_path.read_text(encoding="utf-8")
    assert "key: GOOGLE_CLIENT_ID" in text
    idx = text.index("key: GOOGLE_CLIENT_ID")
    snippet = text[idx : idx + 80]
    assert "sync: false" in snippet


def test_settings_exposes_google_client_id() -> None:
    """Django settings must define GOOGLE_CLIENT_ID defaulting to empty string."""
    assert hasattr(settings, "GOOGLE_CLIENT_ID")
    assert isinstance(settings.GOOGLE_CLIENT_ID, str)

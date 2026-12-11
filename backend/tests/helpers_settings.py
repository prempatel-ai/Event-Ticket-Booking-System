"""Subprocess helpers for testing Django settings with clean, dotenv-free environments."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from datetime import timedelta
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent.parent
_BASE_ENV_KEYS = (
    "SYSTEMROOT",
    "WINDIR",
    "PATH",
    "TEMP",
    "TMP",
    "PATHEXT",
    "COMSPEC",
    "USERPROFILE",
    "HOME",
)


class SettingsLoadError(RuntimeError):
    """Raised when importing config.settings in an isolated subprocess fails."""


def build_clean_env(extra_env: dict[str, str]) -> dict[str, str]:
    """Construct a minimal OS environment with DISABLE_DOTENV=1 and caller overrides."""
    clean = {key: os.environ[key] for key in _BASE_ENV_KEYS if key in os.environ}
    clean["DISABLE_DOTENV"] = "1"
    clean["PYTHONPATH"] = str(BACKEND_DIR)
    clean.update(extra_env)
    return clean


def _serialize_setting(value: Any) -> Any:
    """Convert non-JSON types returned from config.settings into deterministic JSON values."""
    if isinstance(value, timedelta):
        return value.total_seconds()
    if isinstance(value, Path):
        return str(value)
    if isinstance(value, tuple):
        return [_serialize_setting(item) for item in value]
    if isinstance(value, list):
        return [_serialize_setting(item) for item in value]
    if isinstance(value, dict):
        return {str(k): _serialize_setting(v) for k, v in value.items()}
    return value


def load_settings(env: dict[str, str], attrs: list[str]) -> dict[str, Any]:
    """Import config.settings in a fresh subprocess and return requested attribute values."""
    script = (
        "import json, importlib\n"
        "from datetime import timedelta\n"
        "from pathlib import Path\n"
        "s = importlib.import_module('config.settings')\n"
        f"attrs = {json.dumps(attrs)}\n"
        "def ser(v):\n"
        "    if isinstance(v, timedelta): return v.total_seconds()\n"
        "    if isinstance(v, Path): return str(v)\n"
        "    if isinstance(v, (list, tuple)): return [ser(x) for x in v]\n"
        "    if isinstance(v, dict): return {str(k): ser(x) for k, x in v.items()}\n"
        "    return v\n"
        "print(json.dumps({name: ser(getattr(s, name, None)) for name in attrs}))\n"
    )
    proc = subprocess.run(
        [sys.executable, "-c", script],
        cwd=BACKEND_DIR,
        env=build_clean_env(env),
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise SettingsLoadError(proc.stderr or proc.stdout)
    return json.loads(proc.stdout.strip())


def run_manage(env: dict[str, str], *args: str) -> subprocess.CompletedProcess[str]:
    """Execute manage.py in a subprocess with an isolated clean environment."""
    return subprocess.run(
        [sys.executable, "manage.py", *args],
        cwd=BACKEND_DIR,
        env=build_clean_env(env),
        capture_output=True,
        text=True,
        check=False,
    )

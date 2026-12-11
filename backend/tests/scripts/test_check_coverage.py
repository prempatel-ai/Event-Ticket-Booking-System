"""Tests for backend/scripts/check_coverage.py threshold enforcement."""

import json
from pathlib import Path
from typing import Any

from scripts.check_coverage import evaluate_coverage, main


def _report(total_percent: float, files: dict[str, tuple[int, int, list[int]]]) -> dict[str, Any]:
    """Build a synthetic pytest-cov JSON structure for testing."""
    file_entries: dict[str, Any] = {}
    for path, (num_stmt, covered, missing) in files.items():
        pct = 100.0 if num_stmt == 0 else (covered / num_stmt) * 100.0
        file_entries[path] = {
            "summary": {
                "num_statements": num_stmt,
                "covered_lines": covered,
                "percent_covered": pct,
            },
            "missing_lines": missing,
        }
    return {
        "totals": {"percent_covered": total_percent},
        "files": file_entries,
    }


def test_passes_when_overall_and_critical_thresholds_met(tmp_path: Path) -> None:
    """Exit 0 when overall >= 90% and apps/common + apps/*/services are 100%."""
    report_path = tmp_path / "coverage.json"
    report_path.write_text(
        json.dumps(
            _report(
                94.5,
                {
                    "apps/common/clock.py": (20, 20, []),
                    "apps/bookings/services/booking_service.py": (30, 30, []),
                    "apps/bookings/views.py": (20, 17, [10, 11, 12]),
                    "apps/common/__init__.py": (0, 0, []),
                },
            )
        ),
        encoding="utf-8",
    )
    assert main([str(report_path)]) == 0


def test_fails_when_overall_below_90_percent() -> None:
    """Even with critical directories at 100%, overall < 90% fails."""
    failures = evaluate_coverage(
        _report(
            89.99,
            {
                "apps/common/clock.py": (10, 10, []),
                "apps/events/services/event_service.py": (10, 10, []),
            },
        )
    )
    assert len(failures) == 1
    assert "89.99%" in failures[0]


def test_fails_when_common_module_below_100_percent() -> None:
    """Missing line inside apps/common/ triggers failure even if overall >= 90%."""
    failures = evaluate_coverage(
        _report(
            98.0,
            {
                "apps/common/error_handler.py": (50, 49, [177]),
            },
        )
    )
    assert len(failures) == 1
    assert "apps/common/error_handler.py" in failures[0]
    assert "[177]" in failures[0]


def test_fails_when_service_module_below_100_percent_with_windows_paths() -> None:
    """Windows backslashes under apps/*/services/ are normalized and enforced at 100%."""
    failures = evaluate_coverage(
        _report(
            97.5,
            {
                r"apps\events\services\event_service.py": (40, 39, [72]),
            },
        )
    )
    assert len(failures) == 1
    assert "apps/events/services/event_service.py" in failures[0]
    assert "[72]" in failures[0]


def test_missing_report_file_returns_nonzero(tmp_path: Path) -> None:
    """Missing JSON report path exits with code 1 cleanly."""
    assert main([str(tmp_path / "does_not_exist.json")]) == 1

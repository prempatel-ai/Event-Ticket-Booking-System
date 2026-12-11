"""Verify backend coverage thresholds from pytest-cov JSON output."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

OVERALL_MIN_PERCENT = 90.0
CRITICAL_PATH_PATTERNS = (
    re.compile(r"^apps/common/"),
    re.compile(r"^apps/[^/]+/services/"),
)


def _normalize_path(raw_path: str) -> str:
    """Normalize OS path separators and extract path relative to apps/ when present."""
    normalized = raw_path.replace("\\", "/")
    marker = "/apps/"
    if marker in normalized:
        normalized = "apps/" + normalized.split(marker, 1)[1]
    elif normalized.startswith("./apps/"):
        normalized = normalized[2:]
    return normalized


def is_critical_file(file_path: str) -> bool:
    """Return True if file_path falls under apps/common/ or apps/*/services/."""
    normalized = _normalize_path(file_path)
    return any(pattern.search(normalized) for pattern in CRITICAL_PATH_PATTERNS)


def evaluate_coverage(report: dict[str, Any]) -> list[str]:
    """Return a list of threshold violation messages; empty means all gates pass."""
    failures: list[str] = []
    totals = report.get("totals", {})
    total_percent = float(totals.get("percent_covered", 0.0))
    if total_percent < OVERALL_MIN_PERCENT:
        failures.append(
            f"Overall coverage {total_percent:.2f}% is below {OVERALL_MIN_PERCENT:.2f}%."
        )

    files = report.get("files", {})
    for raw_path in sorted(files):
        if not is_critical_file(raw_path):
            continue
        entry = files[raw_path]
        summary = entry.get("summary", {})
        missing = entry.get("missing_lines", [])
        num_statements = int(summary.get("num_statements", 0))
        covered_lines = int(summary.get("covered_lines", 0))
        if num_statements > 0 and covered_lines < num_statements:
            percent = float(summary.get("percent_covered", 0.0))
            failures.append(
                f"{_normalize_path(raw_path)} coverage {percent:.2f}% < 100.00% "
                f"(missing lines: {missing})"
            )
    return failures


def main(argv: list[str] | None = None) -> int:
    """CLI entry point reading coverage.json and enforcing Part G thresholds."""
    parser = argparse.ArgumentParser(description="Enforce backend coverage thresholds.")
    parser.add_argument(
        "json_path",
        nargs="?",
        default="reports/coverage.json",
        help="Path to pytest-cov JSON report (default: reports/coverage.json).",
    )
    args = parser.parse_args(argv)
    path = Path(args.json_path)
    if not path.is_file():
        print(f"ERROR: Coverage report not found at {path}", file=sys.stderr)
        return 1

    report = json.loads(path.read_text(encoding="utf-8"))
    total_percent = float(report.get("totals", {}).get("percent_covered", 0.0))
    print(f"Total coverage: {total_percent:.2f}% (min {OVERALL_MIN_PERCENT:.2f}%)")

    failures = evaluate_coverage(report)
    if failures:
        for msg in failures:
            print(f"FAIL: {msg}", file=sys.stderr)
        return 1

    print("Coverage gates passed: overall >= 90% and 100% in apps/common and apps/*/services.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

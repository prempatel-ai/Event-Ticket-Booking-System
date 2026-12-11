"""Run the concurrency test suite N times consecutively to surface flaky races."""

import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent


def main(argv: list[str] | None = None) -> int:
    """Execute `pytest tests/concurrency -q -x` count times and exit non-zero on failure."""
    args = sys.argv[1:] if argv is None else argv
    runs = int(args[0]) if args else 20
    cmd = [sys.executable, "-m", "pytest", "tests/concurrency", "-q", "-x"]
    for idx in range(1, runs + 1):
        result = subprocess.run(
            cmd,
            cwd=BACKEND_DIR,
            capture_output=True,
            text=True,
            check=False,
        )
        summary = (result.stdout.strip().splitlines() or ["no output"])[-1]
        print(f"Run {idx}/{runs}: {summary}")
        if result.returncode != 0:
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            return result.returncode
    print(f"{runs}/{runs} passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Replace events on a live backend with rows from data/events_form_data.csv."""

import csv
import json
import os
import sys
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE_URL = os.environ.get("API_BASE_URL", "https://event-ticket-booking-system-l4fh.onrender.com").rstrip("/")
CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "events_form_data.csv"


def request_json(method: str, path: str, body: dict | None = None, token: str = "") -> dict | list | None:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = Request(f"{BASE_URL}{path}", data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else None
    except HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {path} -> {exc.code}: {err_body}") from exc


def to_iso_utc(date_str: str, time_str: str) -> str:
    dt = datetime.strptime(f"{date_str.strip()} {time_str.strip()}", "%Y-%m-%d %I:%M %p")
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def main() -> int:
    email = os.environ.get("ADMIN_EMAIL", "prem@gmail.com").strip()
    password = os.environ.get("ADMIN_PASSWORD", "").strip()
    if not password:
        print("Set ADMIN_EMAIL and ADMIN_PASSWORD env vars first.", file=sys.stderr)
        return 1

    auth = request_json("POST", "/api/auth/login", {"email": email, "password": password})
    token = auth["access"]

    existing = request_json("GET", "/api/events?include_past=true", token=token) or []
    deleted = 0
    for ev in existing:
        try:
            request_json("DELETE", f"/api/events/{ev['id']}", token=token)
            deleted += 1
        except RuntimeError as exc:
            print(f"Skip delete {ev['id']} ({ev['name']}): {exc}")
    print(f"Deleted {deleted}/{len(existing)} existing events.")

    created = 0
    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            payload = {
                "code": row["event_code"].strip(),
                "name": row["event_name"].strip(),
                "description": row["description"].strip(),
                "category": row["category"].strip().lower(),
                "starts_at": to_iso_utc(row["date"], row["start_time"]),
                "venue": row["venue"].strip(),
                "street_address": row["street_address"].strip(),
                "city": row["city"].strip(),
                "state": row["state"].strip(),
                "ticket_price": row["ticket_price"].strip(),
                "seats_available": int(row["seats_available"]),
            }
            ev = request_json("POST", "/api/events", payload, token=token)
            created += 1

            lineup_raw = (row.get("lineup") or "").strip()
            if lineup_raw:
                for p in json.loads(lineup_raw):
                    request_json(
                        "POST",
                        f"/api/events/{ev['id']}/lineup",
                        {
                            "name": p["name"],
                            "role": p.get("role", "Performer"),
                            "short_description": p.get("description", ""),
                        },
                        token=token,
                    )

    print(f"Created {created} events from {CSV_PATH.name}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

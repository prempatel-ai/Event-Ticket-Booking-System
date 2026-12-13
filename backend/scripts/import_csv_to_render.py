"""Replace events on a live backend with rows from data/events_form_data.csv."""

import csv
import json
import os
import sys
import uuid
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


def upload_image(event_id: int, img_url: str, token: str) -> None:
    with urlopen(Request(img_url, headers={"User-Agent": "EventHub/1.0"}), timeout=20) as img_resp:
        img_bytes = img_resp.read()
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="image"; filename="cover.jpg"\r\n'
        f"Content-Type: image/jpeg\r\n\r\n"
    ).encode("utf-8") + img_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")
    req = Request(
        f"{BASE_URL}/api/events/{event_id}/images",
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": f"multipart/form-data; boundary={boundary}",
        },
        method="POST",
    )
    with urlopen(req, timeout=30):
        pass


def map_role(raw_role: str) -> str:
    r = raw_role.strip().lower()
    if "headlin" in r or "lead" in r or "captain" in r:
        return "headliner"
    if "opening" in r or "support" in r:
        return "opening_act"
    if "guest" in r:
        return "guest"
    if "host" in r:
        return "host"
    if "speak" in r or "keynote" in r or "panel" in r:
        return "speaker"
    return "performer"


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
    by_code = {ev["code"]: ev for ev in existing}

    created = 0
    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            code = row["event_code"].strip().upper()
            ev = by_code.get(code)
            if not ev:
                payload = {
                    "code": code,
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

            existing_lineup = request_json("GET", f"/api/events/{ev['id']}/lineup", token=token) or []
            if not existing_lineup and (row.get("lineup") or "").strip():
                for p in json.loads(row["lineup"]):
                    request_json(
                        "POST",
                        f"/api/events/{ev['id']}/lineup",
                        {
                            "name": p["name"],
                            "role": map_role(p.get("role", "")),
                            "short_description": p.get("description", ""),
                        },
                        token=token,
                    )

            existing_imgs = request_json("GET", f"/api/events/{ev['id']}/images", token=token) or []
            if not existing_imgs and (row.get("event_images") or "").strip():
                first_img = row["event_images"].split("|")[0].strip()
                try:
                    upload_image(ev["id"], first_img, token)
                except Exception as exc:
                    print(f"Image skip {code}: {exc}")

    print(f"Done: created {created} new events (total CSV rows processed).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

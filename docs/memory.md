# memory.md: Agent Working Memory

The agent updates this file after every task. Keep it short, accurate and current. Never delete the Locked Decisions section.

## 1. Status (update every task)
- Current phase: 0 (not started)
- Current task: T0.1
- Last commit: none
- Backend tests: 0 passing / coverage: n/a
- Frontend tests: 0 passing
- Deployed: backend NO, frontend NO

## 2. Locked decisions (user-approved, do not change)
| # | Decision |
|---|---|
| 1 | Django + DRF, JWT (SimpleJWT, access + refresh), PostgreSQL, React + Tailwind SPA, Vercel + Render |
| 2 | Production Postgres = Render free Postgres (grading is within about 15 days, expiry accepted) |
| 3 | No Redis. No rate limiting. No pagination |
| 4 | Admin = `is_staff`, created by `seed_admin`. Register always makes a normal user |
| 5 | All event endpoints require JWT. Frontend login wall |
| 6 | `GET /api/events` and search: upcoming only by default, `include_past=true` includes started events |
| 7 | Search params: `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` (combinable) |
| 8 | Event code: trimmed, uppercased, unique on stored value; DB CHECK `code <> ''` |
| 9 | Only `seats_available` is stored (no total capacity). DB CHECK `seats_available >= 0`. PUT never writes it. It changes only via create, add-seats (atomic increment), booking, cancellation |
| 10 | Started means `starts_at <= now`, same cutoff for booking and cancelling. Time comes from an injectable clock |
| 11 | Admins can book. Same event can be booked twice. No per-booking max |
| 12 | UTC storage. API requires timezone-aware ISO 8601 |
| 13 | One consistent error envelope (see api.md). 400 invalid input incl. duplicate code, 401 unauthenticated, 403 forbidden (incl. cancelling someone else's booking), 404 not found, 409 state conflicts |
| 14 | Event delete uses PROTECT FK. 409 if any booking exists, including cancelled |
| 15 | Booking = single conditional UPDATE on seats (no `select_for_update`). Price snapshot is read after the update inside the same transaction |
| 16 | Cancel: read booking + event first (404, 403, already cancelled, started checks), then conditional status flip; the row count stops double-cancel; then restore seats, all in one transaction |
| 17 | Login by email: `AbstractUser`, `username = None`, `USERNAME_FIELD = "email"`, lowercase on save, unique constraint on `Lower(email)`. Register takes `name`, `email`, `password` |
| 18 | Category fixed choices (concert, conference, sports, theatre) defined once in a single constant |
| 19 | Booking stores both `unit_price` and `total_price`. CHECK `total_price = unit_price * tickets` |
| 20 | Extra CHECK: `(status = 'cancelled') = (cancelled_at IS NOT NULL)` |
| 21 | Ticket count strictness: reject 0, negatives, 1.5, "2", true, null. Python `bool` is an `int`, so check `type(value) is int` |
| 22 | Refresh-on-401 interceptor is built late (Phase 13), low priority |
| 23 | Headline concurrency test: 50 parallel bookings for 10 seats, exactly 10 succeed. Runs on real Postgres |
| 24 | Seed one demo admin on the deployed app. Credentials go in README |

## 3. Planner defaults (not yet reviewed by the owner; treat as active, flag if the owner changes them)
- Frontend language: JavaScript (JSX), not TypeScript. Vite. Tailwind 3.x.
- Tokens in `localStorage`. Access 60 min, refresh 7 days. Register returns user + tokens.
- List/search return a plain JSON array. No `GET /api/events/:id` endpoint.
- Event create/update may use a past `starts_at`. `code` max 32 chars, `name`/`venue` max 200.
- Seat inputs (create, add-seats) max 1,000,000. Ticket count max 2,147,483,647 (above that is a 400, avoids DB overflow).
- PUT containing `seats_available` is rejected with 400 (not silently ignored).
- Admin controls are inline on the events page (no separate admin page).
- Currency via `VITE_CURRENCY`, default USD. Light theme only.
- No CI workflow. Local Docker Compose for Postgres. `seed_demo_events` command is allowed as a small convenience.

## 4. Progress checklist
Tick as tasks finish (IDs match `docs/TDD-tasks.md`).
- [ ] Phase 0: T0.1 T0.2 T0.3
- [ ] Phase 1: T1.1 T1.2 T1.3 T1.4 T1.5
- [ ] Phase 2: T2.1 T2.2 T2.3
- [ ] Phase 3: T3.1 T3.2
- [ ] Phase 4: T4.1 T4.2 T4.3 T4.4
- [ ] Phase 5: T5.1 T5.2 T5.3 T5.4 T5.5 T5.6
- [ ] Phase 6: T6.1 T6.2 T6.3
- [ ] Phase 7: T7.1 T7.2 T7.3 T7.4 T7.5 T7.6
- [ ] Phase 8: T8.1 T8.2
- [ ] Phase 9: T9.1 T9.2 T9.3 T9.4
- [ ] Phase 10: T10.1 T10.2 T10.3 T10.4
- [ ] Phase 11: T11.1
- [ ] Phase 12: T12.1 T12.2 T12.3
- [ ] Phase 13: T13.1 T13.2
- [ ] Phase 14: T14.1 T14.2 T14.3

## 5. Blockers (agent writes questions for the owner here)
(none)

## 6. Deviations and small decisions (agent logs anything not specified in the docs)
(none)

## 7. Owner-only actions (agent reminds, owner does)
- [ ] Create the public GitHub repo and add `origin`
- [ ] Create Render Postgres + web service (use `render.yaml`), set env vars
- [ ] Create Vercel project for `frontend/`, set `VITE_API_BASE_URL`
- [ ] Export every AI session unedited into `prompts/` and name the tool (Claude for planning, Antigravity for coding). Include the planning chat
- [ ] Take screenshots for README
- [ ] Final live smoke test with the demo admin and a normal user

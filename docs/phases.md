# phases.md: Phase Plan

Task-level detail (tests to write first, green and refactor notes) is in `docs/TDD-tasks.md`. This file defines the order, scope, deliverables, commit expectations, verification gates and known traps for each phase. Work the phases in order. Do not start a phase until the previous phase's gate passes.

## 1. How phases work
1. Backend is finished (Phases 0 to 8) before frontend work starts (Phases 9 to 13), so the UI is built against a stable API.
2. Each phase ends with a **gate**: a list of commands and checks. All must pass. Record the result in `docs/memory.md` Status.
3. Each task follows Red -> Green -> Refactor with separate commits (`docs/agent.md` section 3).
4. Scope is closed. Anything not in the phase's "In scope" list is out. If you think something is missing, log it in `memory.md` "Deviations and small decisions" and continue.
5. Never skip ahead. Never leave a phase with failing tests, uncommitted work, or a stale `memory.md`.

## 2. Overview
| Phase | Name | Tasks | Side | Depends on | Expected commits | Owner action needed |
|---|---|---|---|---|---|---|
| 0 | Bootstrap and shared plumbing | T0.1 to T0.3 | backend | none | 8 to 12 | create GitHub repo, add `origin` |
| 1 | Accounts and auth | T1.1 to T1.5 | backend | 0 | 15 to 20 | none |
| 2 | Event model and validation | T2.1 to T2.3 | backend | 1 | 9 to 12 | none |
| 3 | Event read APIs (list, search) | T3.1, T3.2 | backend | 2 | 6 to 8 | none |
| 4 | Event admin write APIs | T4.1 to T4.4 | backend | 3 | 12 to 16 | none |
| 5 | Booking | T5.1 to T5.6 | backend | 4 | 18 to 24 | none |
| 6 | Cancel and my bookings | T6.1 to T6.3 | backend | 5 | 9 to 12 | none |
| 7 | Concurrency and hardening | T7.1 to T7.6 | backend | 6 | 10 to 14 | none |
| 8 | Backend deployment prep and seeds | T8.1, T8.2 | backend | 7 | 6 to 8 | deploy to Render, share URL |
| 9 | Frontend foundation and auth screens | T9.1 to T9.4 | frontend | 8 | 12 to 16 | none |
| 10 | Events dashboard, search, booking | T10.1 to T10.4 | frontend | 9 | 15 to 20 | none |
| 11 | My Bookings | T11.1 | frontend | 10 | 4 to 6 | none |
| 12 | Admin UI | T12.1 to T12.3 | frontend | 11 | 9 to 12 | none |
| 13 | Polish and token refresh | T13.1, T13.2 | frontend | 12 | 6 to 9 | none |
| 14 | Deployment, README, final checks | T14.1 to T14.3 | both | 13 | 6 to 10 | Vercel deploy, screenshots, `prompts/`, AI Usage reflection |

Total target: roughly 140 to 190 commits. Commit counts are planning estimates, not quotas. What matters is the visible rhythm.

## 3. Phase details

### Phase 0: Bootstrap and shared plumbing
**Goal:** a repo with docs committed, a Django project running on real PostgreSQL, pytest wired up, and the shared building blocks (clock, domain exceptions, JSON error envelope) that every later phase relies on.
**Read:** `project_documentation.md` (sections 2 to 5), `architecture.md` (sections 1, 2, 5, 7), `rules.md`.
**In scope:** repo scaffold, `.gitignore`, README skeleton, `docker-compose.yml`, Django project, settings from env, pytest config, `common` app (clock, exceptions, error handler, validators stub), conftest fixtures and factories skeleton, custom User stub so `AUTH_USER_MODEL` is set before the first migration.
**Out of scope:** any endpoint other than test-only views, real models beyond the User stub, frontend.
**Deliverables:** `README.md`, `.gitignore`, `docker-compose.yml`, `prompts/README.md`, `backend/` skeleton, `apps/common/*`, `tests/conftest.py`, `tests/factories.py`.
**Commit plan:** `chore: scaffold repo and docs` -> `chore(db): add docker compose postgres` -> Red/Green/Refactor for T0.2 (3 commits) -> Red/Green/Refactor for T0.3, split by clock, exceptions, error handler (6 to 9 commits).
**Gate:**
- `docker compose up -d db` then `cd backend && pytest -q` passes.
- `python manage.py makemigrations --check` reports no changes.
- `GET /api/nope` returns the JSON error envelope (covered by test).
**Traps:**
- `AUTH_USER_MODEL` must be set before the first `migrate`. Changing it later is painful.
- pytest-django creates a test database, so the DB user needs CREATEDB. The official Postgres image user is a superuser, so this works with the compose file.
- Never fall back to SQLite when `DATABASE_URL` is missing. Fail loudly instead.

### Phase 1: Accounts and auth
**Goal:** email-based user model, register, login, token refresh, and an idempotent `seed_admin` command.
**Read:** `api.md` section 3, `architecture.md` sections 3 (User) and 6.
**In scope:** `User` model and manager, `Lower(email)` unique constraint, register/login/refresh endpoints, error mapping for auth failures, `seed_admin`.
**Out of scope:** logout, password reset, email verification, profile endpoints, throttling.
**Deliverables:** `apps/accounts/{models,serializers,views,urls,tokens,services}.py`, `management/commands/seed_admin.py`, migrations, `tests/accounts/*`.
**Commit plan:** per task, one Red, one Green, optional Refactor. T1.2 and T1.3 share the token helper, extracted in a Refactor commit.
**Gate:**
- `pytest tests/accounts -q` green.
- Manual check: `seed_admin` run twice leaves exactly one admin and the admin can log in via the API.
- No code path sets `is_staff` from request data (test exists).
**Traps:**
- SimpleJWT works with `USERNAME_FIELD = "email"`, but call `authenticate(email=..., password=...)`.
- The DB uniqueness test must bypass the manager (raw create) to prove the constraint itself works.
- Same error and message for unknown email and wrong password.

### Phase 2: Event model and validation
**Goal:** the `Event` table with every rule enforced by the database, plus strict serializers and computed fields.
**Read:** `architecture.md` section 3 (Event), `api.md` section 4 (validation notes).
**In scope:** `Event` model, constants (`CATEGORIES`), normalization, DB constraints and index, write serializer, read serializer fields `has_started` and `is_sold_out`, `events/rules.py` (`is_started`), `StrictIntegerField`, `AwareDateTimeField`.
**Out of scope:** endpoints (they come in Phases 3 and 4).
**Deliverables:** `apps/events/{models,constants,rules,serializers}.py`, `apps/common/validators.py`, migrations, `tests/events/test_event_model.py`, `test_event_serializer.py`.
**Commit plan:** T2.1 triplet, T2.2 triplet, T2.3 triplet. Refactor commits extract `constants.py` and `rules.py`.
**Gate:**
- DB-level tests prove constraints reject bad rows inserted with `bulk_create` or queryset `update` (bypassing `save()`).
- `makemigrations --check` clean.
- Boundary test: `starts_at == now` counts as started.
**Traps:**
- In Django 5.1+ use `CheckConstraint(condition=...)`, not `check=`.
- `upper(trim(code))` CHECK must be verified against real Postgres, not assumed.
- `save()` normalization does not run on `bulk_create`. That is intentional for the constraint tests.

### Phase 3: Event read APIs (list, search)
**Goal:** authenticated list and search of upcoming events with `include_past`.
**Read:** `api.md` section 4 (GET endpoints), `architecture.md` section 1.
**In scope:** `selectors.py` (upcoming and search), query-param serializer, two views, URL ordering.
**Out of scope:** pagination, ordering options, event detail endpoint.
**Deliverables:** `apps/events/selectors.py`, `views.py`, `urls.py`, `tests/events/test_event_list_api.py`, `test_event_search_api.py`.
**Commit plan:** T3.1 triplet, then T3.2 in several Red/Green pairs (one per filter group) plus one Refactor that turns the filter chain into a rules list.
**Gate:**
- Every filter tested alone and in combination; every invalid input returns 400 with the envelope.
- `/api/events/search` is not captured by an `<id>` route (test).
- `pytest -q` green.
**Traps:**
- Register `search` before the `<int:pk>` route.
- `date_to` is inclusive for the whole UTC day, so use `< date_to + 1 day`.
- Unknown params are ignored, malformed known params are 400.

### Phase 4: Event admin write APIs
**Goal:** create, replace, delete events and add seats, admin only, with strict validation and no lost updates.
**Read:** `api.md` section 4 (write endpoints) and 6, `architecture.md` section 4 (Add seats, Event update).
**In scope:** `IsStaffUser` permission, `EventService` (create, update, delete, add_seats), four views.
**Out of scope:** the delete-blocked-by-bookings rule (added in T5.6 once `Booking` exists), PATCH.
**Deliverables:** `apps/common/permissions.py`, `apps/events/services/event_service.py`, views, URLs, `tests/events/test_event_create_api.py`, `test_event_update_api.py`, `test_event_delete_api.py`, `test_add_seats_api.py`.
**Commit plan:** four task triplets. Refactor commits: translate `IntegrityError` for code in one place; share validation between create and update.
**Gate:**
- Permission matrix for these endpoints passes (anon 401, user 403, admin success).
- PUT never touches `seats_available` (test with a concurrent queryset change).
- Add-seats issues exactly one UPDATE (query-count test).
**Traps:**
- PUT must use `save(update_fields=[...])` limited to the six editable fields.
- Duplicate code must be a 400 field error even when two requests race (catch `IntegrityError`).
- Strict int check is `type(v) is int` because `True` is an `int`.

### Phase 5: Booking
**Goal:** `Booking` model and the booking flow with the guarded UPDATE, price snapshot, and every business rule from the assessment.
**Read:** `architecture.md` section 4 (Book), `api.md` sections 5 and 6, `principles.md` section 2.
**In scope:** `Booking` model and constraints, `BookRequestSerializer`, `BookingService.book`, book view, booking output serializer, the delete-blocked rule.
**Out of scope:** cancel and my-bookings (Phase 6).
**Deliverables:** `apps/bookings/{models,serializers,views,urls}.py`, `services/booking_service.py`, migrations, `tests/bookings/test_booking_model.py`, `test_ticket_count_validation.py`, `test_booking_service.py`, `test_book_api.py`.
**Commit plan:** T5.1 to T5.6 each Red/Green/Refactor. T5.3 and T5.4 are the core: keep the Green commits minimal and extract `_diagnose_failed_reservation` in a Refactor.
**Gate:**
- Failure paths leave seats unchanged and create no booking row (tests).
- Price snapshot survives a later price change (test).
- `started == now` is rejected (test).
- Deleting an event with any booking returns 409 (test).
- `pytest -q` green.
**Traps:**
- Do not read seats, compute in Python, then save. One guarded UPDATE only.
- Read `ticket_price` after the UPDATE, inside the same transaction.
- Check order for a failed reservation: not found, then started, then seats.
- `Decimal` money only, quantized to 2 places.

### Phase 6: Cancel and my bookings
**Goal:** safe cancellation and the user's bookings list.
**Read:** `architecture.md` section 4 (Cancel), `api.md` section 5.
**In scope:** `CancellationService`, cancel view, `selectors.bookings_for_user`, my-bookings view with `can_cancel`.
**Out of scope:** refunds, admin cancel override, booking detail endpoint.
**Deliverables:** `services/cancellation_service.py`, selectors, views, URLs, `tests/bookings/test_cancel_service.py`, `test_cancel_api.py`, `test_my_bookings_api.py`.
**Commit plan:** T6.1 to T6.3 triplets. Refactor reuses `events/rules.py`.
**Gate:**
- Check order is tested: not found, owner, already cancelled, started.
- Lost-race test shows seats are not restored twice.
- Query count for my-bookings is constant between 1 and 20 bookings.
**Traps:**
- The conditional status flip row count is what prevents double cancel. Do not rely on the earlier read.
- Admins get no override. Cancelling another user's booking is 403 even for staff.
- Restore seats and flip status in one transaction so a failure rolls back both.

### Phase 7: Concurrency and hardening
**Goal:** prove the system cannot oversell and that cancellation is safe under parallel load, then close coverage and robustness gaps.
**Read:** `TDD-tasks.md` Phase 7, `architecture.md` section 4 (Invariant).
**In scope:** the five concurrency tests, coverage gaps, permission matrix test, malformed-input tests.
**Out of scope:** load testing tools, new features.
**Deliverables:** `tests/concurrency/*`, extra tests, `pytest.ini` coverage threshold.
**Commit plan:** one Red/Green/Refactor per task. If a concurrency test fails, fix the service in a `fix(...)` commit and keep the test.
**Gate:**
- The headline test (50 threads, 10 seats) passes 20 times in a row (`for i in 1..20`). Record the result in `memory.md`.
- `pytest --cov=apps --cov-report=term-missing --cov-fail-under=90` passes; `services/` and `common/` at 100%.
- The permission matrix covers every endpoint.
- `ruff check .` clean.
**Traps:**
- Use `@pytest.mark.django_db(transaction=True)`. Each thread opens its own DB connection and must close it in `finally`.
- Use a `threading.Barrier` so threads start together. No sleeps.
- Fixed random seed in the mixed-operations test, otherwise failures are not reproducible.

### Phase 8: Backend deployment prep and seeds
**Goal:** the backend boots with production settings and is ready for Render.
**Read:** `architecture.md` sections 7 and 9, `project_documentation.md` section 4.
**In scope:** production settings, whitenoise, gunicorn, `build.sh`, `render.yaml`, `seed_demo_events`.
**Out of scope:** CI pipelines, Docker image for the backend, monitoring.
**Deliverables:** updated `settings.py`, `backend/build.sh`, `render.yaml`, `requirements.txt` finalized, `management/commands/seed_demo_events.py`, tests.
**Commit plan:** T8.1 triplet, T8.2 triplet, then a `docs:` commit adding a deploy checklist to the README.
**Gate:**
- With `DEBUG=False` and production env vars set locally, `python manage.py check --deploy` shows no errors and the app serves requests under gunicorn.
- Seed commands are idempotent (tests).
- **OWNER:** creates Render Postgres and web service from `render.yaml`, sets env vars (`SECRET_KEY`, `DATABASE_URL`, `DB_SSL_REQUIRE=True`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`), and shares the live URL. Agent then verifies with an API walkthrough (register, login, list, book, cancel, admin create) and records the URL in `memory.md`.
**Traps:**
- Render free web services have no shell, so `seed_admin` runs inside `build.sh`.
- Render Postgres needs SSL, so `DB_SSL_REQUIRE=True`.
- Set `SECURE_PROXY_SSL_HEADER` because Render terminates TLS.
- Free services cold-start; first request can take about a minute.
- Free Render Postgres expires after about 30 days. Accepted; documented as a limitation.

### Ticket 10: Admin UI Foundation (CR-03)
**Goal:** design tokens, 19 extracted icons, shared `src/ui/` primitives + overlays, CSS-responsive admin shell (`Sidebar`, `Topbar`, `MobileHeader`, `MobileTabBar`), placeholder routes, Playwright pixel-parity harness (`shell-desktop` and `shell-mobile` at 0 diff), and anti-slop guardrails.
**Status:** Complete (mock-only foundation; no backend calls).

### Admin Frontend Tickets (after Ticket 10)
- Overview screen (`Main.dc.html` / `MMain.dc.html`)
- Events list and edit (`MForm.dc.html` / `MFormEdit.dc.html`)
- New event (`NewEvent.dc.html` / `MNewEvent.dc.html`)
- Bookings (`Bookings.dc.html` / `MBookings.dc.html`, without QR code)
- Gate check-in (`Checkin*.dc.html` / `MCheckin*.dc.html`)
- Connect admin UI to live backend + auth guard

### Phase 9: Frontend foundation and auth screens (public app — pending public design)
**Goal:** a working React app shell with design tokens, API client, auth state and the login and register screens.
**Read:** `ui.md` sections 1 to 3 and 6, `design.md`, `ux.md` sections 1 and 5.
**In scope:** Vite + React + Tailwind 3, tokens, Inter font, router, Vitest setup, `api/*`, `AuthContext`, `ProtectedRoute`, `Button`, `Input`, `ErrorBanner`, `AuthLayout`, Login and Register pages, `vercel.json`.
**Out of scope:** events UI, toasts beyond a basic provider, admin.
**Deliverables:** `frontend/` project, `src/api`, `src/context`, `src/components/ui`, `src/pages/{Login,Register}Page.jsx`, tests.
**Commit plan:** T9.1 scaffold in 3 to 4 `chore`/`build` commits, then triplets for T9.2 to T9.4.
**Gate:**
- `npm test -- --run`, `npm run lint`, `npm run build` all pass.
- `/` renders public events anonymously without logging in, and `/bookings` stays protected; register and log in against the local backend in the browser (record in `memory.md`).
- `tailwind.config.js` contains all tokens from `design.md`; no arbitrary hex values in components.
**Traps:**
- Wrap every `localStorage` access in try/catch.
- Vite dev proxy for `/api` avoids CORS locally; production uses `VITE_API_BASE_URL`.
- Do not store the user object without its tokens, or vice versa.

### Phase 10: Events dashboard, search, booking
**Goal:** the main screen: browse, filter, and book with correct disabled states.
**Read:** `ui.md` section 4, `ux.md` sections 2 to 5, `design.md` section 3.
**In scope:** `EventCard`, `EventGrid`, `EventFilters`, `BookDialog`, `Modal`, `Badge`, `Skeleton`, `EmptyState`, toast provider, `useEvents`, `useDebounce`, `lib/money.js`, `lib/format.js`, `lib/errors.js`, URL-synced filters.
**Out of scope:** admin controls (Phase 12), My Bookings (Phase 11).
**Deliverables:** components, hooks, `EventsPage.jsx`, tests.
**Commit plan:** triplets for T10.1 to T10.4. Refactors extract `money.js` and `format.js`.
**Gate:**
- Anonymous users browse, search, and filter events with no session; clicking Book as anonymous redirects to `/login`.
- Book is disabled and labeled for sold-out and started events (tests and manual check with `include_past`).
- Booking updates the seat count and handles a 409 by showing the message and refetching.
- Slow-load hint appears after 4 seconds (fake-timer test).
- `npm test -- --run`, lint and build pass.
**Traps:**
- Ignore stale responses (AbortController or request id) so fast typing cannot show old results.
- Debounce only text inputs; selects and dates apply immediately.
- Compute totals in integer cents, never floats.
- Send `tickets` as a number, not a string.

### Phase 11: My Bookings
**Goal:** list bookings and cancel the ones that can still be cancelled.
**Read:** `ui.md` section 5, `ux.md` flow 5.
**In scope:** `MyBookingsPage`, `BookingList`, `BookingCard`, `useBookings`, cancel confirm dialog.
**Out of scope:** filters or search on bookings.
**Deliverables:** components, page, tests.
**Commit plan:** T11.1 split into 2 or 3 Red/Green pairs (list, cancel visibility, cancel action) plus one Refactor.
**Gate:**
- Cancel button appears only when `can_cancel` is true.
- Cancelling updates the row and the event's seats on the events page after navigation.
- `already_cancelled` and `event_started` errors refetch and show messages.
**Traps:**
- Use `can_cancel` from the API, not the browser clock.
- Disable the confirm button while the request is in flight to prevent double cancel.

### Phase 12: Admin UI
**Goal:** admins can add, edit and delete events and add seats from the events page.
**Read:** `ui.md` section 4 (admin components), `ux.md` flows 6 and 7.
**In scope:** `EventFormDialog`, `AddSeatsDialog`, `ConfirmDeleteDialog`, admin controls on `EventCard`, header "New event" button.
**Out of scope:** bulk actions, separate admin page.
**Deliverables:** three dialogs, wiring in `EventsPage`, tests.
**Commit plan:** T12.1 to T12.3 triplets.
**Gate:**
- Admin controls are invisible to normal users and visible to the seeded admin.
- API field errors appear on the matching inputs (duplicate code test).
- Deleting an event with bookings shows the clear 409 message and keeps the card.
- Local datetime converts to UTC ISO on submit and back on edit (tests, including a non-UTC timezone case).
**Traps:**
- `datetime-local` has no timezone: convert with `new Date(value).toISOString()`.
- Edit mode must not send `seats_available` (the API rejects it).
- Hide controls with `isAdmin`, but remember the server is the real guard.

### Phase 13: Polish and token refresh
**Goal:** resilient sessions and a finished feel on every screen size.
**Read:** `ux.md` sections 3, 6, 7, `design.md`.
**In scope:** refresh-on-401 interceptor (single-flight, retry once), responsive pass at 360, 768, 1280 px, keyboard and focus audit, reduced motion, loading/empty/error consistency, 404 page, page titles.
**Out of scope:** new features, animations beyond the design spec, dark mode.
**Deliverables:** updated `api/client.js`, `AuthContext`, small fixes, tests for bugs found.
**Commit plan:** T13.1 triplet, then several focused `fix`/`refactor` commits for polish.
**Gate:**
- Interceptor tests pass: one refresh for parallel 401s, one retry only, logout on refresh failure.
- No horizontal scroll at 360 px; dialogs usable by keyboard only.
- `npm test -- --run`, lint, build pass.
**Traps:**
- Never refresh on non-401 errors or on auth endpoints themselves (login, register, refresh), or you create loops.
- Refresh in flight must block other requests from starting their own refresh.

### Phase 14: Deployment, README, final checks
**Goal:** both apps live, README complete, every deliverable verified.
**Read:** `project_documentation.md` sections 7 to 9, `assessment.md` Deliverables.
**In scope:** Vercel config, CORS update, README (all required sections), test report, screenshots wiring, final verification.
**Out of scope:** new features.
**Deliverables:** final `README.md`, `docs/screenshots/` references, updated `memory.md`.
**Commit plan:** `docs:` commits per README section, `chore:` for config.
**Gate (final):**
- A fresh clone follows the README and gets both apps running locally.
- Backend and frontend suites pass; coverage thresholds hold; the test report is pasted in the README with date and counts.
- `git log` shows the Red/Green/Refactor rhythm; every AI-assisted commit has the trailer (the agent lists any exceptions).
- Live smoke test: register, login, search, book, cancel, admin create, edit, add seats, delete.
- README contains: explanation, local setup, screenshots, test report, "My AI Usage", assumptions, limitations, demo admin credentials, live links.
- **OWNER:** deploys the frontend on Vercel, sets `VITE_API_BASE_URL`, takes screenshots, exports every AI session unedited into `prompts/` (naming each tool), writes the reflection part of "My AI Usage" in his own words, and makes the repo public.
**Traps:**
- After Vercel gives a URL, add it to `CORS_ALLOWED_ORIGINS` on Render and redeploy.
- Mixed content: the frontend is HTTPS, so the API URL must be HTTPS.
- `vercel.json` must rewrite all paths to `/index.html` or deep links 404.
- Do not edit or summarize the AI history files in `prompts/`.

## 4. Cross-phase gates
| After | Gate | Check |
|---|---|---|
| Phase 6 | API complete | every endpoint in `api.md` exists and is tested |
| Phase 7 | Backend correct | concurrency suite stable, coverage thresholds met |
| Phase 8 | Backend live | owner deployed, API walkthrough passes against the live URL |
| Ticket 10 | Admin UI foundation | tokens, shared primitives, shell, parity harness, guardrails green |
| Ticket 11 | Admin Overview & Events | mock API, Overview, Events list/edit/delete/export, D1–D6 green |
| Phase 12 | Feature complete | every UI item in the assessment exists and works against the live API |
| Phase 14 | Release | final gate above |

## 5. Owner checkpoint timeline
1. Before Phase 0: create the public GitHub repo, add `origin`.
2. After Phase 8: deploy the backend on Render, share the URL.
3. During Phase 14: deploy the frontend on Vercel, take screenshots.
4. Throughout: export each AI session into `prompts/` as you finish it, do not wait until the end.
5. Before submitting: write the reflection in "My AI Usage", set the repo public, test the live links once more.
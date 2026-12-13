# memory.md: Agent Working Memory

The agent updates this file after every task. Keep it short, accurate and current. Never delete the Locked Decisions section.

## 1. Status (update every task)
- Current phase: Complete (Backend Phases 0–8, Admin Console, User App Overhaul, Razorpay Integration, Documentation)
- Current task: Production submission ready (live Render API + live Vercel SPA + Razorpay test checkout + 6 seeded movies with posters & cast)
- Last commit: `25acf31` (docs: add EventHub logo and tracked screenshots to README)
- Backend tests: `140` passed across booking, Razorpay, and common suites (`6/6` in `test_razorpay_api.py`); `ruff check` and `makemigrations --check --dry-run` clean
- Frontend tests: Targeted user & admin Vitest suites (`HomePage`, `EventPage`, `CheckoutPage`, `BookingsPage`, `WishlistAndProfile`, `AdminLayout`, `ActivityPage`, `CheckInPage`, `App`) passing; `eslint` clean; `npm run build` (`454` modules) passing
- Deployed: backend YES (`https://event-ticket-booking-system-l4fh.onrender.com`), frontend YES (`https://event-ticket-booking-system-teal.vercel.app`)

## 2. Locked decisions (user-approved, do not change)
| # | Decision |
|---|---|
| 1 | Django + DRF, JWT (SimpleJWT, access + refresh), PostgreSQL, React + Tailwind SPA, Vercel + Render |
| 2 | Production Postgres = Render free Postgres (grading is within about 15 days, expiry accepted) |
| 3 | No Redis. No rate limiting. No pagination |
| 4 | Admin = `is_staff`, created by `seed_admin`. Register always makes a normal user |
| 5 | Event browsing (GET list, GET search) is public. Booking, bookings and all admin writes require JWT. Owner change CR-01 after Phase 5; deviates from the assessment heading 'Events (Protected)'; list in README assumptions |
| 6 | `GET /api/events` and search: upcoming only by default, `include_past=true` includes started events |
| 7 | Search params: `name`, `venue`, `city`, `q`, `category`, `date_from`, `date_to`, `min_price`, `max_price` (combinable) |
| 8 | Event code: optional on create (auto-generated as `<PREFIX>-<4 chars>` from `name` when omitted via DB-arbitrated savepoint retries), optional on PUT (omitted keeps current); supplied values trimmed, uppercased, unique on stored value; DB CHECK `code <> ''` |
| 9 | Only `seats_available` is stored (no total capacity). DB CHECK `seats_available >= 0`. PUT never writes it. It changes only via create, add-seats (atomic increment), booking, cancellation |
| 10 | Started means `starts_at <= now`, same cutoff for booking and cancelling. Time comes from an injectable clock |
| 11 | Admins can book. Same event can be booked twice. No per-booking max |
| 12 | UTC storage. API requires timezone-aware ISO 8601 |
| 13 | One consistent error envelope (see api.md). 400 invalid input incl. duplicate code, 401 unauthenticated, 403 forbidden (incl. cancelling someone else's booking), 404 not found, 409 state conflicts |
| 14 | Event delete uses PROTECT FK. 409 if any booking exists, including cancelled |
| 15 | Booking = single conditional UPDATE on seats (no `select_for_update`). Price snapshot is read after the update inside the same transaction |
| 16 | Cancel: read booking + event first (404, 403, already cancelled, started checks), then conditional status flip; the row count stops double-cancel; then restore seats, all in one transaction |
| 17 | Login by email: `AbstractUser`, `username = None`, `USERNAME_FIELD = "email"`, lowercase on save, unique constraint on `Lower(email)`. Register takes `name`, `email`, `password` |
| 18 | Category fixed choices (`concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`) defined once in a single constant |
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
- [x] Phase 0: T0.1 T0.2 T0.3
- [x] Phase 1: T1.1 T1.2 T1.3 T1.4 T1.5
- [x] Phase 2: T2.1 T2.2 T2.3
- [x] Phase 3: T3.1 T3.2
- [x] Phase 4: T4.1 T4.2 T4.3 T4.4
- [x] Phase 5: T5.1 T5.2 T5.3 T5.4 T5.5 T5.6
- [x] Phase 6: T6.1 T6.2 T6.3 (incl. CR-01)
- [x] Phase 7: T7.1 T7.2 T7.3 T7.4 T7.5 T7.6
- [x] Phase 8: T8.1 T8.2
- [x] Ticket 10: Admin UI Foundation (CR-03)
- [x] Ticket 11: Admin Overview & Events (CR-04)
- [x] Phase 9: User Frontend (`/`, `/events/:id/seats`, `/bookings`, `/profile`, `/login`, `/register`)
- [x] Phase 10: Admin Bookings & Gate Check-in UI
- [x] Phase 11: Razorpay-style two-column checkout & BookMyShow-style seat selection
- [x] Phase 12: Live Django/PostgreSQL API integration (`httpClient.js`, `liveAdminApi.js`, `userApi.js`, `authApi`)
- [x] Phase 13: Geist-style `Toast`, `AvatarDropdown` user menu, `CityPickerModal`, `HeroCarousel`, `EventFilterBar`
- [x] Phase 14: Production frontend deployment (Vercel — `https://event-ticket-booking-system-teal.vercel.app` with `frontend/vercel.json` SPA rewrites)
- [x] Post-Phase Enhancements: User app UI overhaul, Wishlist & Profile, Featured marquee, Movie category & cast blueprints, Razorpay checkout + Admin sync, Gate Check-In continuous camera scanner, READMEs & screenshots

## 5. Blockers (agent writes questions for the owner here)
(none)

## 6. Deviations and small decisions (agent logs anything not specified in the docs)
- Python runtime: `Python 3.13.9` with `Django==5.2.20`, `djangorestframework==3.18.3`, `psycopg[binary]==3.3.10`.
- Local PostgreSQL 16 runs via Docker Compose inside WSL2 Ubuntu (`Docker Compose v2.40.3`) exposing `localhost:5432` to the Windows Python runtime.
- Git repository initialized with `--object-format=sha256` to match the existing `origin` remote (`https://github.com/prempatel-ai/Event-Ticket-Booking-System.git`), building on its initial `LICENSE` commit (`47a7027`).
- `ApiNotFoundView` accepts all standard HTTP methods (`GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS`) on `api/<path:rest>` and raises DRF `NotFound` so unknown `/api/*` routes always return the 404 JSON envelope regardless of `DEBUG`.
- `config/settings.py` validates `DATABASE_URL` presence and parses `JWT_ACCESS_MINUTES` / `JWT_REFRESH_DAYS` via `_env_int`. Settings tests patch `dotenv.load_dotenv` when reloading `config.settings` so local `.env` does not mask missing-env assertions.
- AI co-author trailers use `Google Antigravity <antigravity@google.com>` and `Claude <noreply@anthropic.com>` instead of `<AI@users.noreply.github.com>` because `AI@users.noreply.github.com` resolves to `github.com/ai` (Andrey Sitnik).
- `ensure_admin` / `seed_admin` sets `is_superuser=True` alongside `is_staff=True` so Django `/admin` remains usable; the app's API admin rule remains `is_staff`.
- `LoginSerializer` uses `trim_whitespace=False` on `password` so leading/trailing spaces in passwords are preserved rather than silently trimmed.
- `AwareDateTimeField` converts parsed offset-aware datetimes to UTC via `.astimezone(UTC)` and formats outputs with trailing `Z`; date-only strings (`YYYY-MM-DD`) parse as naive via `parse_datetime` and fail with the timezone-offset message.
- `apps/events/constants.py` defines `DUPLICATE_CODE_MESSAGE` alongside `CODE_MAX_LENGTH`, `NAME_MAX_LENGTH`, and `Category`.
- `QueryParamsSerializer` strips blank/whitespace-only string parameters in `to_internal_value` so `?param=` and empty strings behave uniformly as omitted for both `QueryDict` requests and plain `dict` inputs.
- `POST /api/events/{id}/add-seats` allows adding seats to already-started events (no restriction in assessment; consistent with past `starts_at` allowed on create/update).
- `is_valid_pk` in `apps/events/constants.py` guards against primary keys outside signed 64-bit PostgreSQL `bigint` (`INT64_MAX`) in `get_event` and `EventService.delete` so oversized ids return 404 instead of DB overflow errors.
- `Booking` composite index named `bookings_user_booked_idx` (under Django's 30-character `models.E034` limit); `ordering_newest_first_in_selector` from `docs/TDD-tasks.md` T5.1 is deferred to Phase 6 (T6.3) when `bookings_for_user` selector is added.
- `BookingService.book` applies `is_valid_pk(event_id)` right after integer validation so huge ids yield 404 (`EventNotFound`) cleanly while preserving `400 -> 404` check order.
- CR-01 (owner change after Phase 5): `GET /api/events` and `GET /api/events/search` are public (`AllowAny`) so anonymous visitors can browse events; invalid or expired `Authorization` headers on those GET routes still return 401 `invalid_token` via `JWTAuthentication`.
- `CancellationService.cancel` loads the booking with `select_related("event")` (`is_valid_pk` guard for oversized IDs), validates `NotBookingOwner -> BookingAlreadyCancelled -> EventAlreadyStarted`, conditionally flips `status=confirmed` to `cancelled` before restoring `events_event.seats_available` in a single `transaction.atomic()` block, and leaves `request.data` untouched in `CancelView` so arbitrary/malformed bodies are ignored.
- `bookings_for_user` selector uses `select_related("event")` and orders by `("-booked_at", "-id")`, verified at constant O(1) query count for 1 and 20 bookings in `GET /api/bookings/me`; `tests/test_endpoint_access_matrix.py` enforces role status expectations and introspects `get_resolver()` so every `/api/*` endpoint must be declared in `ACCESS_MATRIX`.
- `make_users(n)` in `tests/concurrency/helpers.py` passes `password=None` to `make_user` so parallel setup creates PostgreSQL `User` rows without redundant PBKDF2 hashing; `scripts/repeat_concurrency.py 20` passed `20/20` consecutive runs (`29 passed` each).
- Phase 7 bugs caught and fixed: (1) `EventService.delete` maps commit-time deferred FK `IntegrityError` to `EventHasBookings`; (2) `Booking.total_price` widened to `DecimalField(20, 2)` (`bookings/0002_alter_booking_total_price.py`) so max price x `INT32_MAX` fits without overflow; (3) `StrictJSONParser` handles deep nesting `RecursionError` and rejects lone UTF-16 surrogates / NUL chars iteratively as `400 ParseError`; (4) `AwareDateTimeField` catches `OverflowError` on boundary UTC offset conversions.
- Mutation checks confirmed test failure on simulated regressions for `BookingService.book`, `CancellationService._flip_status`, `EventService.update`, and `EventService.add_seats`, with production code restored cleanly after each.
- Production settings silence `security.W005` and `security.W021` when `DEBUG=False` because HSTS `includeSubDomains` and `preload` remain intentionally `False` on shared `*.onrender.com` hosts while keeping `manage.py check --deploy` warning-free (`System check identified no issues (2 silenced).`).
- `test_smoke_test.py` targets `127.0.0.1` instead of `localhost` on `live_server.url` to avoid Windows IPv6 `::1` fallback latency in `urllib`; local production-mode proof ran on Windows via `manage.py runserver --noreload` (on an available local port with `SECURE_SSL_REDIRECT=False`), while Gunicorn targets Linux/Render.
- Unverified until the first live Render Blueprint deploy: `DB_SSL_REQUIRE=True` against Render's internal `DATABASE_URL` and `PYTHON_VERSION=3.13.9` accepted by Render's Python runtime.
- CR-02 (Event Details v2) + owner category & media decisions:
  - `Category` expanded from 4 to 6 choices (`concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`); `DEMO_EVENTS` expanded to 18 events (17 upcoming, 1 started, rupee-scale prices, 8 allowed Indian city/state pairs, 40–300 char descriptions). Note: an already-seeded DB keeps prior demo rows untouched (`get_or_create`); recreate the free DB or delete demo events before re-seeding to load the refreshed dataset.
  - Added optional `description` (500), `street_address` (200), `city` (100), `state` (100) to `Event` (`default=""`); `SafeCharField` rejects `NUL` and lone UTF-16 surrogates at serializer validation as well as `StrictJSONParser`.
  - Event code is auto-generated on create when omitted (`code_prefix_from_name` + 4-char `secrets.choice` suffix from `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, up to 10 savepoint retries on `events_event_code_uniq`). The UI displays code as non-editable, while the API keeps accepting `code` on create/PUT to preserve the assessment's duplicate-code rule (API immutability can be added later if requested).
  - Event images (`EventImage`: max 6 per event, JPG/PNG/WebP magic-byte validated, <= 5 MB, single cover enforced via partial unique index) and lineup (`EventPerformer`: `name`, `role`, `short_description`, optional `photo_data`) are stored as `bytea` in PostgreSQL via dedicated `/api/events/{id}/images*` and `/api/events/{id}/lineup*` endpoints so media survives ephemeral Render web-service restarts without external storage; `EventSerializer` keeps its exact 14-field CR-02 contract.
  - Pending owner decisions for later tickets: `draft/publish` status, admin list endpoints & pagination, `"Past"` status definition, delete-event cascade vs booking cancellation behavior, booking reference codes, check-in, activity log, overview stats, and public-side UI design (not yet provided).
  - Ticket 10 (CR-03 Admin UI Foundation) real path & planner defaults:
    - Real design directory path is `UI/admin/` (not `UI/UX/admin/`); ignored at root via `/UI/` in `.gitignore` so `frontend/src/ui/` remains tracked. `Artboard-wu4n.dc.html` is a blank artboard and excluded from extraction, leaving 17 artboards (42 hex colors including `#2F5BEA`/`#FFFFFF`/`#FFF` variants, 19 `24x24` icons).
    - Responsive breakpoint: `<768px` uses mobile header (`56px`) + bottom tab bar (`68px`); `>=768px` uses desktop sidebar (`260px`) + topbar (`64px`), switched purely by CSS classes (`md:` / `md:hidden`).
    - Tailwind `preflight` is disabled (`corePlugins: { preflight: false }`) to preserve native content-box & line-height parity with `.dc.html`; bordered primitives include explicit `border-solid` and shell bars/nav items preserve exact content-box heights.
    - Derived states not present in design artboards: `Button` disabled/loading uses `bg-chip text-subtle cursor-not-allowed shadow-none`; `:focus-visible` uses a `2px` `brand` outline (`base.css`).
    - `Sample data` indicator in `Topbar` renders only when `VITE_API_MODE === "mock"`; dev-only `?parity=1` query param injects `{ events: 12 }` nav badge count (`MODE !== "production"`). No frontend auth guard is implemented yet (deferred to backend integration ticket).
  - Ticket 11 (CR-04 Admin Overview & Events) deviations & planner defaults:
    - D1 (owner): Removed `LiveDot` and all green dot indicators (`●`, `#22B573`) across components; enforced via `guardrails.test.js` and `parity/patches.js` (`noGreenDots`).
    - D2 (owner): `Form.dc.html` table is outdated (`reference-outdated`); desktop `/admin/events` reuses Overview `EventsPanel` + `Form.dc.html` drawer chrome + `MFormEdit.dc.html` edit form.
    - D3 (backend rule): `DeleteEventSection` blocks deletion (`"{n} bookings exist, so this event can't be deleted."`) when `bookingsTotal > 0` instead of auto-cancelling bookings.
    - D4 (planner defaults pending owner confirmation): `PAST_AFTER_HOURS = 24`, `QUICK_ADD_SEATS = 50`, `"Today"` label rule (`same UTC day && already started`), `Menu` items (`View bookings`, `Copy event code`), sort labels, text Date/Time inputs, and `/admin/activity` placeholder copy.
    - D5 (owner visual feedback): Removed heavy glowing `shadow-brand` from primary buttons in favor of crisp `shadow-nav` + hover transitions (`hover:bg-brand-ink` / `hover:bg-canvas-alt`).
    - D6 (owner visual feedback): Desktop `Bookings this week` uses interactive `BarChart` with `Online` / `Mobile` channel toggle in EventHub brand colors (`#2F5BEA` / `#7C9BFF`).
  - Phase 12 T12.1 progress: New event form follows `NewEvent.dc.html` and `MNewEvent.dc.html`, including generated code preview, event fields, image selection/cover handling, performer lineup, live preview, draft/publish actions, and a React DayPicker date selector (1930–2030). Follow-up fixed missing card padding, removed the extra page title/description block, gave calendar navigation arrows dedicated grid columns, and restyled the picker to match the supplied reference in the light palette (348px panel, padded seven-column grid, compact month/year controls, soft selected day). Creation currently uses the in-memory mock API; image and performer files are retained only in that mock store. Backend integration and persistence remain pending. Targeted ESLint and Vite build passed; frontend tests were not rerun.

## 7. Owner-only actions (agent reminds, owner does)
- [x] Create the public GitHub repo and add `origin` (`https://github.com/prempatel-ai/Event-Ticket-Booking-System.git`)
- [x] Create the public GitHub repo and add `origin` (`https://github.com/prempatel-ai/Event-Ticket-Booking-System.git`)
- [x] Deploy the Render Blueprint (`render.yaml`) per `docs/deploy.md` (`https://event-ticket-booking-system-l4fh.onrender.com`)
- [x] Create Vercel project for `frontend/`, set `VITE_API_BASE_URL` (`https://event-ticket-booking-system-teal.vercel.app`)
- [x] Export AI chat history into `prompts/conversation-transcript.jsonl`
- [x] Capture screenshots for `README.md` (`docs/screenshots/`)
- [x] Final live smoke verification with demo admin and user flows (Razorpay test checkout, QR pass, admin check-in)

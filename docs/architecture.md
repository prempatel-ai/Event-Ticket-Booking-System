# architecture.md

## 1. Backend layers and dependency rule
```
HTTP request
  -> urls
  -> views (thin: auth, permissions, parse, call service/selector, serialize)
  -> serializers (shape + field validation only, no business rules)
  -> services (business rules + transactions; all writes)
  -> selectors (read queries and filtering; no side effects)
  -> models (data + DB constraints)
  -> PostgreSQL
```
- Dependencies point downward only. Services and selectors never import from views or serializers.
- Services raise domain exceptions (plain Python, no DRF imports). One exception handler maps them to HTTP.
- Views never contain `if` chains about business rules. Services never read `request`.

## 2. Backend modules
```
apps/common/
  clock.py          Clock protocol (now()), SystemClock, get_clock()/set_clock() for tests, FixedClock for tests
  exceptions.py     DomainError(code, message) base + subclasses (see 5)
  error_handler.py  DRF exception handler -> error envelope; also JSON handler500 for /api/*
  views.py          ApiNotFoundView catch-all route for unknown /api/* URLs
  validators.py     StrictIntegerField (type(v) is int), AwareDateTimeField, SafeCharField, constants
  permissions.py    IsStaffUser (is_staff), authenticated by default
apps/accounts/      models.py (User, UserManager), serializers.py, views.py, urls.py, management/commands/seed_admin.py
apps/events/        models.py (Event, EventImage, EventPerformer), constants.py (Category, PerformerRole),
                    rules.py (has_started, is_sold_out, code_prefix_from_name, detect_image_content_type),
                    selectors.py, services/event_service.py, services/media_service.py,
                    serializers.py, views.py, urls.py, management/commands/seed_demo_events.py
apps/bookings/      models.py (Booking), services/booking_service.py, services/cancellation_service.py,
                    selectors.py, serializers.py, views.py, urls.py
```
Services are small classes taking dependencies in the constructor (`clock`). Views get them from factory functions (`get_booking_service()`) that call `get_clock()` per request, so tests override time globally through one fixture.

## 3. Data model
### User (apps/accounts)
- `AbstractUser` with `username = None`, `USERNAME_FIELD = "email"`, `REQUIRED_FIELDS = ["name"]`.
- Fields: `email` (unique), `name` (max 150), `password`, `is_staff`, `is_active`, `date_joined`.
- Drop `first_name`/`last_name` usage; use `name`.
- Manager lowercases and strips email in `create_user` and `create_superuser`.
- Constraint: `UniqueConstraint(Lower("email"))`.
- Must exist before the first migration of any app (set `AUTH_USER_MODEL = "accounts.User"`).

### Event (apps/events)
| Field | Type | Notes |
|---|---|---|
| id | BigAutoField | PK |
| code | CharField(32) | optional on create (auto-generated from `name` when omitted); trimmed + uppercased; unique |
| name | CharField(200) | |
| description | CharField(500) | `blank=True, default=""` |
| venue | CharField(200) | |
| street_address | CharField(200) | `blank=True, default=""` |
| city | CharField(100) | `blank=True, default=""` |
| state | CharField(100) | `blank=True, default=""` |
| category | CharField(20) | choices from `Category` (`concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`) |
| starts_at | DateTimeField | timezone-aware, UTC |
| ticket_price | DecimalField(10,2) | |
| seats_available | IntegerField | |
| created_at, updated_at | DateTimeField | auto |

### EventImage & EventPerformer (apps/events)
- `EventImage`: `event` FK(CASCADE), `data` `BinaryField` (JPG/PNG/WebP `<= 5 MB`), `content_type`, `filename`, `size_bytes`, `is_cover`, `sort_order`. Max 6 images per event enforced under `Event.select_for_update()`. DB partial `UniqueConstraint` ensures at most one `is_cover=True` per event, plus CHECK constraints on MIME type and `0 < size_bytes <= 5 MB`.
- `EventPerformer`: `event` FK(CASCADE), `name` (150, non-empty CHECK), `role` (`PerformerRole` choices), `short_description` (160, `default=""`), optional `photo_data` `BinaryField` + `photo_content_type` + `photo_size_bytes` with consistency CHECK constraint, `sort_order`.

Constraints (DB level, Django 5.1+ `CheckConstraint(condition=...)`):
- `UniqueConstraint(code)`
- `CHECK (seats_available >= 0)`
- `CHECK (ticket_price >= 0)`
- `CHECK (code <> '')`
- `CHECK (code = upper(trim(code)))` (verify it renders and applies correctly in Postgres)
- Index on `starts_at`. Default ordering `(starts_at, id)`.

### Booking (apps/bookings)
| Field | Type | Notes |
|---|---|---|
| id | BigAutoField | PK |
| user | FK(User, PROTECT) | |
| event | FK(Event, PROTECT) | PROTECT blocks event delete while any booking exists |
| tickets | IntegerField | |
| unit_price | DecimalField(10,2) | snapshot of event price at booking time |
| total_price | DecimalField(20,2) | `unit_price * tickets` |
| status | CharField(10) | `confirmed` / `cancelled` (TextChoices) |
| booked_at | DateTimeField | set from the clock, not `auto_now_add`, so tests control it |
| cancelled_at | DateTimeField, null | |

Constraints:
- `CHECK (tickets >= 1)`
- `CHECK (total_price = unit_price * tickets)`
- `CHECK (status IN ('confirmed','cancelled'))`
- `CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))`
- Index `(user, -booked_at)`; index on `event`.

## 4. Concurrency design (the hard part)
Principle: every seat change is one atomic SQL statement with its guard in the WHERE clause. The DB serializes them with row locks. No read-then-write on seats in Python.

### Book (`BookingService.book(user, event_id, tickets)`)
Inside `transaction.atomic()`:
1. `now = clock.now()`.
2. Conditional update: `UPDATE events SET seats_available = seats_available - :n WHERE id = :id AND seats_available >= :n AND starts_at > :now`. Use `Event.objects.filter(...).update(seats_available=F("seats_available") - n)`. It returns the affected row count.
3. If count is 0, diagnose with one read (`Event.objects.filter(id=...).first()`): missing -> `EventNotFound`; `starts_at <= now` -> `EventAlreadyStarted`; otherwise -> `NotEnoughSeats` (include current seats in message). Nothing was changed, so no rollback is needed, but the exception exits the atomic block anyway.
4. If count is 1, the event row is now locked by this transaction until commit. Read `ticket_price` from the event now. An admin PUT cannot change it between decrement and read.
5. Insert the Booking: `unit_price = price`, `total_price = price * n`, `status = confirmed`, `booked_at = now`.
6. Commit. If step 5 fails, the whole transaction (including the seat decrement) rolls back.

### Cancel (`CancellationService.cancel(user, booking_id)`)
Inside `transaction.atomic()`:
1. Read booking with `select_related("event")`. Missing -> `BookingNotFound` (404).
2. `booking.user_id != user.id` -> `NotBookingOwner` (403). Admins get no exception to this rule.
3. `booking.status == cancelled` -> `BookingAlreadyCancelled` (409).
4. `booking.event.starts_at <= now` -> `EventAlreadyStarted` (409).
5. Conditional flip: `Booking.objects.filter(id=..., status=confirmed).update(status=cancelled, cancelled_at=now)`. If row count is 0, another request won the race -> `BookingAlreadyCancelled`. The row count is what makes double-cancel safe.
6. Restore seats: `Event.objects.filter(id=...).update(seats_available=F("seats_available") + booking.tickets)`.
7. Commit. Return the refreshed booking.
Known tiny gap: an admin could move `starts_at` between step 4 and commit. Accepted; documented.

### Add seats
`Event.objects.filter(id=...).update(seats_available=F("seats_available") + n)`, count 0 -> `EventNotFound`. Return refreshed event.

### Event update (PUT)
Updates `name, description, venue, street_address, city, state, category, starts_at, ticket_price` (and `code` when supplied; omitted `code` keeps current value; omitted optional text fields reset to `""`) with `update_fields`. It must never write `seats_available`. This is why a concurrent booking cannot be overwritten.

### Event code auto-generation
When `create()` receives no `code`:
1. `code_prefix_from_name(name)` NFKD-folds `name` to ASCII and extracts `[A-Za-z0-9]+` tokens: >=2 tokens -> first char of first two tokens; 1 token -> first 2 chars (padded with `X` if length 1); 0 tokens -> `"EV"`.
2. Suffix is 4 characters chosen via `secrets.choice` from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (omits `0, 1, I, L, O`).
3. Insert-and-retry inside a savepoint (`transaction.atomic()`): catch `events_event_code_uniq` `IntegrityError` and draw a new suffix up to 10 attempts, then raise `RuntimeError`. No application-level pre-check (`exists()`), making generation race-safe.

### Isolation level
Keep Postgres default READ COMMITTED. The guarded `UPDATE` re-evaluates its WHERE against the latest committed row after waiting for the row lock, which is why this is safe.

### Invariant (asserted in concurrency tests)
`seats_available + SUM(tickets of confirmed bookings) = initial_seats + total_added_seats` and `seats_available >= 0` at all times.

## 5. Domain exceptions -> HTTP
| Exception | code | HTTP |
|---|---|---|
| (DRF validation) / `DomainValidationError` | `validation_error` | 400 |
| (not authenticated) | `not_authenticated` | 401 |
| (bad/expired token) | `invalid_token` | 401 |
| `InvalidCredentials` | `invalid_credentials` | 401 |
| (staff required) / `NotBookingOwner` | `permission_denied` | 403 |
| `EventNotFound`, `EventImageNotFound`, `EventPerformerNotFound`, `BookingNotFound`, unknown URL | `not_found` | 404 |
| (wrong method) | `method_not_allowed` | 405 |
| `NotEnoughSeats` | `not_enough_seats` | 409 |
| `EventAlreadyStarted` | `event_started` | 409 |
| `BookingAlreadyCancelled` | `already_cancelled` | 409 |
| `EventHasBookings` | `event_has_bookings` | 409 |
| unhandled | `server_error` | 500 (no stack trace in body) |

## 6. Auth
- `DEFAULT_AUTHENTICATION_CLASSES = [JWTAuthentication]`, `DEFAULT_PERMISSION_CLASSES = [IsAuthenticated]`. Only register, login, refresh are `AllowAny`.
- Admin-only views add `IsStaffUser`.
- Login view: validate input, `authenticate(email=..., password=...)`, issue tokens with `RefreshToken.for_user`, return `{user, access, refresh}`. Same error for unknown email and wrong password.

## 7. Settings
Single `config/settings.py` driven by env vars (see `project_documentation.md`). Skips loading `.env` when `DISABLE_DOTENV` is truthy. `DEBUG` defaults to `False`; production mode requires a non-insecure `SECRET_KEY` (`>=32` chars), enables `SECURE_PROXY_SSL_HEADER`, `SECURE_SSL_REDIRECT` (env-configurable), secure session/CSRF cookies, `SECURE_HSTS_SECONDS` (default 3600 without subdomains/preload; `security.W005`/`W021` silenced), `SECURE_CONTENT_TYPE_NOSNIFF`, and `X_FRAME_OPTIONS="DENY"`. `ALLOWED_HOSTS` and `CSRF_TRUSTED_ORIGINS` automatically append `RENDER_EXTERNAL_HOSTNAME` / `RENDER_EXTERNAL_URL`. `DATABASES` reads `DATABASE_URL` with `DB_SSL_REQUIRE` and `DB_CONN_MAX_AGE` (enabling `CONN_HEALTH_CHECKS` when `> 0`). `USE_TZ = True`, `TIME_ZONE = "UTC"`. CORS is strict allow-list only (`CORS_ALLOW_ALL_ORIGINS = False`). WhiteNoise serves static files via `CompressedStaticFilesStorage`. JSON-only renderers (`StrictJSONParser` + `JSONRenderer`) and stdout `LOGGING` driven by `LOG_LEVEL`.

## 8. Frontend architecture
```
src/
  api/        client.js (fetch wrapper, auth header, ApiError, 401 handling hook), auth.js, events.js, bookings.js
  context/    AuthContext.jsx (user, tokens, login, register, logout), ToastContext.jsx
  hooks/      useEvents(filters), useBookings(), useDebounce(value, ms)
  components/ ui/ (Button, Input, Select, Modal, Badge, Spinner, Skeleton, EmptyState, ErrorBanner, Toast)
              layout/ (AppShell, NavBar, ProtectedRoute, AdminRoute)
              events/ (EventCard, EventGrid, EventFilters, BookDialog, EventFormDialog, AddSeatsDialog, ConfirmDeleteDialog)
              bookings/ (BookingList, BookingCard)
  pages/      LoginPage, RegisterPage, EventsPage, MyBookingsPage, NotFoundPage
  lib/        format.js (money, date/time), money.js (integer-cent math), errors.js (map codes to messages), constants.js
  test/       setup.js, test-utils.jsx, handlers
```
Rules: pages compose components and hooks. Components never call `fetch`; only `api/*` does. `ApiError` carries `status`, `code`, `message`, `fields`. Server clock is authoritative: use `has_started`, `is_sold_out`, `can_cancel` from the API, not local time, for button state.
Routing: `/login`, `/register`, `/` (events, protected), `/bookings` (protected), `*` (not found). Admin controls are conditional on `user.is_staff`, and the server enforces them anyway.

## 9. Deployment
- Render: `render.yaml` defines a free Python web service (`tickets-api`, `rootDir: backend`, `buildCommand: bash build.sh`, `startCommand: gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --access-logfile -`) and a free Postgres (`tickets-db`). `backend/build.sh` runs `pip install -r requirements.txt`, `python manage.py collectstatic --no-input`, `python manage.py migrate --no-input`, `python manage.py seed_admin` (reads `ADMIN_*` env, idempotent), and `python manage.py seed_demo_events` when `SEED_DEMO_DATA=true`. The free tier has no shell, so migrations and seeding run in the build step. Verify any deployment with `backend/scripts/smoke_test.py`. See `docs/deploy.md` for owner setup and troubleshooting.
- Vercel: project root `frontend`, framework Vite, `vercel.json` rewrites all paths to `/index.html`, env `VITE_API_BASE_URL=https://<render-app>.onrender.com/api`. Then add the Vercel URL to `CORS_ALLOWED_ORIGINS` on Render.

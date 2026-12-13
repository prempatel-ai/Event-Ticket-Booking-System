# EventHub Backend API

RESTful backend for the **Event Ticket Booking System**, built with **Django 5.2 LTS**, **Django REST Framework**, **SimpleJWT**, and **PostgreSQL 16** using strict **Test-Driven Development (TDD)**. Designed around database-enforced invariants, atomic concurrency-safe seat reservations, injectable time for deterministic testing, and a unified JSON error envelope.

---

## Table of Contents

1. [Why Django and This Stack](#why-django-and-this-stack)
2. [Test-Driven Development (TDD) Approach](#test-driven-development-tdd-approach)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Concurrency and Payment Flows](#concurrency-and-payment-flows)
6. [Database Schema and Constraints](#database-schema-and-constraints)
7. [Project Structure](#project-structure)
8. [API Reference Summary](#api-reference-summary)
9. [Error Envelope](#error-envelope)
10. [Environment Variables](#environment-variables)
11. [Local Setup and Testing](#local-setup-and-testing)
12. [Deployment](#deployment)

---

## Why Django and This Stack

Choosing **Django 5.2 LTS + DRF + PostgreSQL** over lighter micro-frameworks (FastAPI/Express) was a deliberate architectural trade-off focused on **data integrity, concurrency safety, and velocity**:

| Concern | How This Stack Solves It |
| --- | --- |
| **Zero-oversell concurrency** | Django ORM executes a single conditional `UPDATE ... SET seats_available = seats_available - N WHERE id = ? AND seats_available >= N AND starts_at > now`, letting PostgreSQL serialize row writes without application-level locks or Redis. |
| **Database-enforced invariants** | Django 5.2 `CheckConstraint(condition=...)` and `UniqueConstraint` declarations generate real PostgreSQL `CHECK` and `UNIQUE` constraints (`seats_available >= 0`, `total_price = unit_price * tickets`, `Lower(email)` uniqueness), so invalid rows are impossible even outside app code. |
| **Clean domain separation** | Views stay thin; DRF serializers validate input shapes; framework-free `services/` own transactions and raise `DomainError` subclasses; `selectors/` handle read queries; `rules.py` holds pure Python business predicates. |
| **Minimal external dependencies** | Google ID token verification uses `PyJWT[crypto]` (`PyJWKClient`), and Razorpay order creation + HMAC-SHA256 verification uses Python's standard library (`urllib.request`, `hmac`, `hashlib`)—keeping the dependency footprint small and auditable. |
| **Deterministic testing** | Time is never read directly from `timezone.now()` inside domain logic; an injectable `Clock` (`get_clock()`) enables exact boundary tests (`starts_at == now`) and repeatable parallel tests against real PostgreSQL. |

---

## Test-Driven Development (TDD) Approach

Every backend feature—from custom email authentication and event constraints to atomic booking, cancellation, and Razorpay verification—was developed following a strict **Red-Green-Refactor** cycle against real PostgreSQL (no SQLite test shortcuts):

```mermaid
flowchart LR
    Red["1. RED: Write failing tests for contract, DB constraints, and edge cases"] --> Green["2. GREEN: Implement minimal domain/API code to pass"]
    Green --> Refactor["3. REFACTOR: Extract shared helpers, keep views thin, verify ruff & pytest"]
    Refactor --> Red
```

### Verification Layers

| Test Suite | Location | What It Proves |
| --- | --- | --- |
| **Model & DB Invariants** | `tests/accounts/`, `tests/events/`, `tests/bookings/` | PostgreSQL `CHECK` and `UNIQUE` constraints reject invalid rows even when ORM `save()` is bypassed (`bulk_create` / `update`). |
| **API & Serializer Contracts** | `tests/*/*_api.py` | Exact JSON shapes, strict type validation (`StrictIntegerField`, `AwareDateTimeField`, `StrictDateField`), and constant query counts (`CaptureQueriesContext`). |
| **Access Control Matrix** | `tests/test_endpoint_access_matrix.py` | Verifies anonymous, authenticated user, and staff permissions across every route in one matrix. |
| **Input Robustness** | `tests/test_input_robustness.py` | Ensures malformed JSON, huge IDs, NUL bytes, extreme datetimes, and invalid headers never produce `500` responses. |
| **Concurrency Proofs** | `tests/concurrency/` | Multi-threaded PostgreSQL tests (verified with `scripts/repeat_concurrency.py`) proving zero overselling, single-restoration on double cancel, and safe concurrent `PUT` updates. |

---

## Tech Stack

| Layer | Technology | Pinned Version |
| --- | --- | --- |
| **Runtime** | Python | `3.13.9` |
| **Web Framework** | Django (LTS) | `5.2.20` |
| **API Toolkit** | Django REST Framework | `3.18.3` |
| **Authentication** | `djangorestframework-simplejwt` | `5.5.1` |
| **Google OAuth Verification** | `PyJWT` + `cryptography` | `2.15.1` / `51.0.1` |
| **Payment Gateway** | Razorpay REST API + HMAC-SHA256 | stdlib (`urllib`, `hmac`) |
| **Database** | PostgreSQL (`psycopg[binary]`) | `16` / `3.3.10` |
| **DB Config & Static** | `dj-database-url`, `whitenoise`, `gunicorn` | `3.1.2`, `6.12.0`, `27.0.1` |
| **Testing & Linting** | `pytest`, `pytest-django`, `pytest-cov`, `ruff` | `9.2.0`, `4.14.0`, `7.1.0`, `0.17.7` |

---

## Architecture

Every request flows through strict, unidirectional layers. Domain services and pure rules never import `rest_framework` and never call wall-clock time directly.

```mermaid
flowchart LR
    Client["Client (React SPA / API)"] --> Views["Views (DRF APIView)"]
    Views --> Serializers["Serializers & Strict Validators"]
    Views --> Selectors["Selectors (Read-Only Queries)"]
    Views --> Services["Services (Transactions & Domain Rules)"]
    Services --> Rules["Pure Rules (No Django Imports)"]
    Services --> Models["ORM Models"]
    Selectors --> Models
    Models --> PG[("PostgreSQL 16")]
    Services --> Razorpay["Razorpay Orders API"]
    Views --> Google["Google JWKS (PyJWT)"]
    Views --> Handler["Unified Error Handler"]
```

### Layer Responsibilities

| Module Pattern | Responsibility | Restrictions |
| --- | --- | --- |
| `views.py` | Auth/permission checks, request parsing, HTTP status codes | No business logic, no direct DB writes |
| `serializers.py` | Input shape, strict types (`StrictIntegerField`, `AwareDateTimeField`, `StrictDateField`), output formatting | No side effects |
| `selectors.py` | Read-only `QuerySet` builders and `select_related` / `prefetch_related` queries | Never writes to the DB |
| `services/` | `transaction.atomic()` boundaries, guarded SQL updates, domain exception raising | Zero `rest_framework` imports |
| `rules.py` | Pure functions (`normalize_code`, `has_started`, `is_sold_out`, `can_cancel`) | Zero Django or DRF imports |
| `common/` | Injectable `Clock`, `DomainError` hierarchy, global JSON exception handler, `IsStaffUser` | Shared across all apps |

---

## Concurrency and Payment Flows

### Guarded Seat Reservation (Direct & Razorpay Checkout)

Paid events use a two-step Razorpay flow (`order` -> Checkout modal -> `verify`). Seat decrement happens atomically inside PostgreSQL only after HMAC-SHA256 signature verification succeeds, with idempotency on `payment_id`.

```mermaid
sequenceDiagram
    participant U as User (React)
    participant V as Bookings API
    participant R as Razorpay API
    participant DB as PostgreSQL 16

    U->>V: POST /api/events/{id}/payment/order { tickets }
    V->>DB: Check event open, not started, seats >= tickets
    V->>R: POST /v1/orders (amount in paise, INR)
    R-->>V: { id: order_..., amount, currency }
    V-->>U: { keyId, orderId, amount, prefill }
    U->>R: Complete payment in Razorpay modal
    R-->>U: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
    U->>V: POST /api/events/{id}/payment/verify
    V->>V: Verify HMAC-SHA256(order_id|payment_id)
    V->>DB: BEGIN TRANSACTION
    V->>DB: UPDATE events_event SET seats_available = seats_available - N WHERE id=? AND seats_available >= N AND starts_at > now
    alt 0 rows updated
        V->>DB: ROLLBACK & diagnose (404 / 409 event_started / 409 not_enough_seats)
    else 1 row updated
        V->>DB: Read locked ticket_price & INSERT bookings_booking (status=confirmed, payment_status=paid)
        V->>DB: COMMIT
        V-->>U: 201 Created (Booking + EVT-... reference)
    end
```

### Cancellation & Seat Restoration

`CancellationService.cancel` atomically flips `status` from `confirmed` to `cancelled` (updating `payment_status` to `refunded` when `paid`) **before** incrementing `seats_available`. Because the conditional `UPDATE ... WHERE status='confirmed'` matches 0 rows for any concurrent second request, a booking can never be cancelled or refunded twice.

---

## Database Schema and Constraints

```mermaid
erDiagram
    ACCOUNTS_USER ||--o{ BOOKINGS_BOOKING : places
    ACCOUNTS_USER ||--o{ BOOKINGS_USERNOTIFICATION : receives
    EVENTS_EVENT ||--o{ BOOKINGS_BOOKING : has
    EVENTS_EVENT ||--o{ EVENTS_EVENTIMAGE : has
    EVENTS_EVENT ||--o{ EVENTS_LINEUPMEMBER : features

    ACCOUNTS_USER {
        bigint id PK
        string email UK "Lower(email) unique"
        string name
        boolean is_staff
    }
    EVENTS_EVENT {
        bigint id PK
        string code UK "Trimmed & uppercased"
        string name
        string venue
        string category
        datetime starts_at
        decimal ticket_price ">= 0"
        int seats_available ">= 0"
        boolean check_in_open
    }
    BOOKINGS_BOOKING {
        bigint id PK
        string reference UK "EVT-XXXXXX"
        bigint user_id FK
        bigint event_id FK
        int tickets ">= 1"
        decimal unit_price ">= 0"
        decimal total_price "= unit_price * tickets"
        string status "confirmed | cancelled"
        string payment_provider
        string payment_order_id
        string payment_id
        string payment_status
        datetime booked_at
        datetime cancelled_at
        datetime checked_in_at
    }
```

### Enforced PostgreSQL Constraints

| Table | Constraint | Rule Enforced at DB Level |
| --- | --- | --- |
| `accounts_user` | `accounts_user_email_lower_uniq` | Case-insensitive email uniqueness via `UniqueConstraint(Lower("email"))` |
| `events_event` | `events_event_code_uniq` | Unique event code |
| `events_event` | `events_event_code_normalized` | `code = Upper(Trim(code))` and `code <> ''` |
| `events_event` | `events_event_seats_non_negative` | `seats_available >= 0` |
| `events_event` | `events_event_price_non_negative` | `ticket_price >= 0` |
| `bookings_booking` | `bookings_booking_tickets_positive` | `tickets >= 1` |
| `bookings_booking` | `bookings_booking_total_matches` | `total_price = unit_price * tickets` |
| `bookings_booking` | `bookings_booking_cancelled_at_consistent` | `(status = 'cancelled') = (cancelled_at IS NOT NULL)` |
| `bookings_booking` | `bookings_booking_reference_format` | Unique reference matching `^EVT-[A-Z0-9]{6}$` |

---

## Project Structure

```text
backend/
├── config/
│   ├── settings.py          # Environment-driven Django, PostgreSQL, JWT, CORS, and Razorpay config
│   ├── urls.py              # Root routing, health checks, and catch-all JSON 404
│   └── wsgi.py
├── apps/
│   ├── common/              # Clock, DomainError hierarchy, error handler, validators, permissions
│   ├── accounts/            # Email-based User model, JWT tokens, Google ID token verifier, seed_admin
│   ├── events/              # Event, EventImage, LineupMember, selectors, services, seed_demo_events
│   └── bookings/            # Booking, UserNotification, Razorpay gateway, booking/cancel/payment services
├── tests/
│   ├── accounts/            # User model, register, login, refresh, Google auth, seed_admin
│   ├── events/              # Event model, selectors, list/search/detail/admin CRUD, media, lineup
│   ├── bookings/            # Booking invariants, book/cancel/my-bookings, Razorpay API, admin activity
│   ├── common/              # Clock, exceptions, error handler, permissions, strict validators
│   ├── concurrency/         # Multi-threaded PostgreSQL oversell, double-cancel, and mixed-load proofs
│   ├── test_endpoint_access_matrix.py
│   └── test_input_robustness.py
├── scripts/
│   ├── repeat_concurrency.py
│   └── smoke_test.py
├── build.sh                 # Render build & migration/seed script
├── pytest.ini
├── ruff.toml
├── requirements.txt
└── requirements-dev.txt
```

---

## API Reference Summary

All routes use no trailing slashes (`APPEND_SLASH = False`).

### Health & Authentication

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Database-backed health check |
| `POST` | `/api/auth/register` | Public | Register a standard user and issue JWT pair |
| `POST` | `/api/auth/login` | Public | Authenticate by email + password |
| `POST` | `/api/auth/refresh` | Public | Exchange refresh token for new access token |
| `POST` | `/api/auth/google` | Public | Verify Google ID token and sign in / register |

### Events, Media & Lineup

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List upcoming events (`?include_past=true` optional) |
| `GET` | `/api/events/search` | Public | Filter by `name`, `venue`, `city`, `q`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| `GET` | `/api/events/{id}` | Public | Event detail with ordered `lineup` |
| `GET` | `/api/events/covers` | Public | Event cover image map |
| `POST` | `/api/events` | Admin | Create event |
| `PUT` | `/api/events/{id}` | Admin | Full replace of editable event fields (`seats_available` rejected) |
| `DELETE` | `/api/events/{id}` | Admin | Delete event (returns `409 event_has_bookings` if bookings exist) |
| `POST` | `/api/events/{id}/add-seats` | Admin | Atomically increment `seats_available` |
| `POST` | `/api/events/{id}/check-in` | Admin | Open or close gate check-in and notify ticket holders |
| `GET` / `POST` | `/api/events/{id}/images` | Public / Admin | List or upload event gallery images |
| `GET` / `POST` | `/api/events/{id}/lineup` | Public / Admin | List or add lineup performers |

### Bookings, Razorpay Payments & Gate Check-In

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/events/{id}/book` | User | Direct atomic booking (used for free events and API clients) |
| `POST` | `/api/events/{id}/payment/order` | User | Create Razorpay order in paise (`INR`) |
| `POST` | `/api/events/{id}/payment/verify` | User | Verify Razorpay HMAC-SHA256 signature and reserve seats atomically |
| `GET` | `/api/bookings/me` | User | List caller's bookings newest first |
| `POST` | `/api/bookings/{id}/cancel` | Owner | Cancel booking before start, restore seats, mark Razorpay status `refunded` |
| `GET` / `POST` | `/api/notifications/me` | User | Fetch or mark cancellation/check-in notifications read |
| `GET` | `/api/admin/bookings` | Admin | List all bookings with guest, check-in, and Razorpay payment metadata |
| `GET` | `/api/admin/activity` | Admin | Real-time activity summary and feed |
| `POST` / `GET` | `/api/admin/check-in` | Admin | Scan/admit ticket QR reference and fetch check-in summary |
| `GET` | `/api/admin/payments/status` | Admin | Check Razorpay configuration and active mode (`test` / `live`) |

---

## Error Envelope

Every `4xx` and `5xx` API error returns a consistent JSON envelope:

```json
{
  "error": {
    "code": "not_enough_seats",
    "message": "Not enough seats available.",
    "fields": {}
  }
}
```

(`fields` is included on `400 validation_error` responses.)

| Status | Error Code | Trigger |
| --- | --- | --- |
| `400` | `validation_error` / `payment_verification_failed` | Invalid input, duplicate code, or bad Razorpay signature |
| `401` | `not_authenticated` / `invalid_token` / `invalid_credentials` | Missing/expired JWT or bad credentials |
| `403` | `permission_denied` | Non-staff calling admin endpoints or cancelling another user's booking |
| `404` | `not_found` | Unknown resource ID or unknown `/api/*` path |
| `409` | `not_enough_seats` / `event_started` / `already_cancelled` / `event_has_bookings` | Business-rule state conflict |
| `502` / `503` | `payment_gateway_error` / `payment_not_configured` / `google_not_configured` | External gateway failure or missing credentials |

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` for local development.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (`postgres://...`) |
| `SECRET_KEY` | Prod | Dev fallback | Django secret key (min 32 chars in production) |
| `DEBUG` | No | `False` | Enables local dev defaults and relaxes HTTPS flags |
| `ALLOWED_HOSTS` | Prod | `localhost,127.0.0.1` | Comma-separated hostnames |
| `CORS_ALLOWED_ORIGINS` | Prod | `""` | Comma-separated allowed frontend origins (no trailing slash) |
| `CSRF_TRUSTED_ORIGINS` | Prod | `""` | Comma-separated trusted HTTPS origins |
| `JWT_ACCESS_MINUTES` | No | `60` | Access token lifetime in minutes |
| `JWT_REFRESH_DAYS` | No | `7` | Refresh token lifetime in days |
| `GOOGLE_CLIENT_ID` | Optional | `""` | Google OAuth Web Client ID for Sign-In |
| `RAZORPAY_KEY_ID` | Optional | `""` | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | Optional | `""` | Razorpay Key Secret for order creation and HMAC verification |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Seed | `""` | Credentials used by `python manage.py seed_admin` |
| `SEED_DEMO_DATA` | No | `false` | Seeds realistic demo events and bookings when `true` |

---

## Local Setup and Testing

### 1. Start PostgreSQL and Virtualenv

```powershell
# From repository root: start PostgreSQL 16 via Docker
docker compose up -d db

# Inside backend/
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

### 2. Migrate, Seed, and Run Server

```powershell
python manage.py migrate
python manage.py seed_admin
python manage.py runserver
```

### 3. Run Tests and Checks

```powershell
# Full backend test suite against PostgreSQL
pytest -q

# Concurrency suite repeated 20 times
python scripts/repeat_concurrency.py 20

# Linter and migration drift check
ruff check .
python manage.py makemigrations --check --dry-run
```

---

## Deployment

The backend deploys to **Render** as a Python web service paired with Render Managed PostgreSQL (`render.yaml`):

- **Build command**: `bash build.sh` (installs dependencies, runs `collectstatic`, applies migrations, and runs `seed_admin`)
- **Start command**: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --access-logfile -`
- **Security**: When `DEBUG=False`, `config/settings.py` enforces `SECURE_PROXY_SSL_HEADER`, `SECURE_SSL_REDIRECT`, secure session/CSRF cookies, and HSTS.

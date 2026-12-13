# EventHub — Event Ticket Booking System

Full-stack Event Ticket Booking platform built with **Django 5.2 LTS**, **Django REST Framework**, **PostgreSQL 16**, **React 18**, **Vite 6**, and **Tailwind CSS 3**. Developed using strict **Test-Driven Development (TDD)** with PostgreSQL-enforced invariants, concurrency-safe atomic seat reservations, Razorpay checkout, Google Sign-In, and a real-time Admin Operations Console with QR gate check-in.

**Documentation:** [Backend Architecture & API](backend/README.md) · [Frontend SPA & UI Guide](frontend/README.md) · [Deployment Guide](docs/deploy.md) · [Prompt History](prompts/conversation-transcript.jsonl)

---

## Project Overview

EventHub supports two roles from one unified web application:

- **Attendees:** Browse upcoming concerts, movies, comedy shows, conferences, sports, and theatre events without logging in; filter by city, category, date, or price; inspect venue layouts and performer lineups; save events to a wishlist; pay via Razorpay (or book free events directly); receive scannable `EVT-XXXXXX` QR passes; and cancel bookings before the event starts.
- **Staff Administrators:** Create and update events with cover/gallery images and lineup performers, toggle featured shows, add seats atomically, inspect all bookings and Razorpay payment/refund statuses, monitor live activity feeds, and admit guests at the venue using a continuous `jsQR` camera scanner or manual ticket code lookup.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend API** | Python `3.13.9`, Django `5.2.20` (LTS), Django REST Framework `3.18.3`, SimpleJWT `5.5.1` |
| **Database** | PostgreSQL `16` via `psycopg[binary]` `3.3.10`, `dj-database-url` `3.1.2` |
| **Payments & Auth** | Razorpay Orders API + HMAC-SHA256 (stdlib), Google Identity Services (`PyJWT` `2.15.1` + `cryptography` `51.0.1`) |
| **Frontend SPA** | React `18.3.1`, Vite `6.4.6`, Tailwind CSS `3.4.19`, React Router `6.30.6`, `@fontsource/inter` |
| **QR & Date UI** | `qrcode` `1.5.4`, `jsqr` `1.4.0`, `react-day-picker` `10.0.2` |
| **Testing & Quality** | `pytest` `9.2.0`, `pytest-django`, `pytest-cov`, `ruff` `0.17.7`, Vitest `5.1.2`, Testing Library, ESLint `9.39.5` |
| **Hosting** | Render (Django + Managed PostgreSQL) and Vercel (Vite SPA) |

---

## Architecture

```mermaid
flowchart LR
    Browser["User / Admin Browser (React SPA on Vercel)"] -->|"HTTPS JSON + JWT"| API["Django + Gunicorn API (Render)"]
    API -->|"Atomic SQL + CHECK Constraints"| DB[("PostgreSQL 16")]
    API -->|"Orders API + HMAC-SHA256"| Razorpay["Razorpay Gateway"]
    API -->|"JWKS Verification"| Google["Google OAuth 2.0"]
```

### Core Engineering Guarantees

1. **Zero-Oversell Seat Reservation:** `BookingService.book` executes a single conditional `UPDATE ... SET seats_available = seats_available - N WHERE id = ? AND seats_available >= N AND starts_at > now` inside `transaction.atomic()`, letting PostgreSQL serialize concurrent writes without Redis or pessimistic row locks.
2. **Database-Level Invariants:** PostgreSQL `CHECK` and `UNIQUE` constraints enforce `seats_available >= 0`, `ticket_price >= 0`, `tickets >= 1`, `total_price = unit_price * tickets`, `(status = 'cancelled') = (cancelled_at IS NOT NULL)`, normalized event codes, and case-insensitive email uniqueness (`Lower(email)`).
3. **Strict Layering & Injectable Clock:** Views stay thin; DRF serializers validate shapes and strict types (`StrictIntegerField`, `AwareDateTimeField`, `StrictDateField`); framework-free `services/` own transactions; `selectors/` handle reads; and `get_clock()` makes time-boundary tests deterministic.
4. **Unified Error Envelope:** All `4xx`/`5xx` API responses share `{ "error": { "code", "message", "fields"? } }`.

For full module diagrams, database ERDs, and route specs, see [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

---

## Local Setup (Backend)

1. Start PostgreSQL 16 via Docker Compose from the repository root:
   ```powershell
   docker compose up -d db
   ```
2. Create a Python 3.13 virtual environment, install dependencies, and configure `.env`:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements-dev.txt
   Copy-Item .env.example .env
   ```
3. Apply migrations, seed the admin user and demo events, and start Django:
   ```powershell
   python manage.py migrate
   python manage.py seed_admin --email admin@example.com --password <your-password> --name Admin
   python manage.py seed_demo_events
   python manage.py runserver
   ```

---

## Local Setup (Frontend)

1. Install dependencies inside `frontend/` (Node.js 24+):
   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env
   ```
2. Start the Vite development server on `http://localhost:5173`:
   ```powershell
   npm run dev
   ```
   By default `vite.config.js` proxies `/api` to the Render backend (`VITE_API_PROXY_TARGET` can be set to `http://localhost:8000` for local Django).

---

## API Summary

All API endpoints omit trailing slashes (`APPEND_SLASH = False`).

| Area | Key Endpoints | Auth |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/google` | Public |
| **Events (Read)** | `GET /api/events`, `GET /api/events/search`, `GET /api/events/{id}`, `GET /api/events/{id}/images`, `GET /api/events/{id}/lineup` | Public |
| **Events (Admin)** | `POST /api/events`, `PUT /api/events/{id}`, `DELETE /api/events/{id}`, `POST /api/events/{id}/add-seats`, `POST /api/events/{id}/check-in` | Staff (`is_staff`) |
| **Booking & Pay** | `POST /api/events/{id}/book`, `POST /api/events/{id}/payment/order`, `POST /api/events/{id}/payment/verify` | Authenticated |
| **My Bookings** | `GET /api/bookings/me`, `POST /api/bookings/{id}/cancel`, `GET /api/notifications/me` | Authenticated / Owner |
| **Admin Ops** | `GET /api/admin/bookings`, `GET /api/admin/activity`, `POST /api/admin/check-in`, `GET /api/admin/check-in/summary`, `GET /api/admin/payments/status` | Staff (`is_staff`) |

---

## Running Tests

### Backend (`backend/`)

```powershell
# Full test suite against PostgreSQL
pytest -q

# Razorpay & booking tests
pytest tests/bookings/test_razorpay_api.py -q

# Repeat multi-threaded concurrency tests
python scripts/repeat_concurrency.py 20

# Linter and migration check
ruff check .
python manage.py makemigrations --check --dry-run
```

### Frontend (`frontend/`)

```powershell
# Unit and integration tests (Vitest + Testing Library)
npm test

# Linter and production build
npm run lint
npm run build
```

---

## Test Report

Verified in this workspace after final implementation:

- **Backend (`pytest` on PostgreSQL 16):** `140` passed across booking, Razorpay payment, and common suites (`6` passed in `tests/bookings/test_razorpay_api.py`); `ruff check` and `makemigrations --check --dry-run` exited with `0`.
- **Frontend (`vitest`, `eslint`, `vite build`):** Targeted user & admin Vitest suites (`HomePage`, `EventPage`, `CheckoutPage`, `BookingsPage`, `WishlistAndProfile`, `AdminLayout`, `ActivityPage`, `CheckInPage`, `App`) passed (`0` failures), `eslint` passed with `0` errors on all modified modules, and `npm run build` compiled `454` modules cleanly.

---

## Screenshots

Application reference captures and UI progression artifacts are stored in the repository's `UI/` design references and local verification runs.

---

## Assumptions

1. **Public Event Browsing (CR-01):** `GET /api/events`, `GET /api/events/search`, and `GET /api/events/{id}` are public so visitors can browse events before logging in (deviates from the assessment's "Events (Protected)" heading; booking, My Bookings, and all admin routes still require JWT).
2. **Event Deletion with Bookings:** `DELETE /api/events/{id}` uses `PROTECT` foreign keys and returns `409 event_has_bookings` if any booking exists, preserving financial and audit history.
3. **Seat Accounting:** Only `seats_available` is stored on `Event` and modified exclusively via creation, `add-seats`, booking, and cancellation (`PUT /api/events/{id}` rejects `seats_available` with `400`).
4. **Payment Modes:** Paid events (`ticket_price > 0`) use Razorpay Orders + HMAC-SHA256 verification; free events (`ticket_price == 0`) book directly via `POST /api/events/{id}/book`.
5. **Single Timezone & Currency:** All datetimes are stored in UTC and displayed for the event schedule; payment orders settle in `INR` (paise).

---

## Known Limitations

- **Free-Tier Cold Starts:** Render free web services spin down after inactivity; the first request after idle can take 30–60 seconds.
- **Ephemeral Media Storage on Render:** Uploaded event gallery and performer images stored on local filesystem storage reset across Render container redeploys unless backed by external object storage.
- **No Automated Refund API Call:** Cancelling a Razorpay-paid booking atomically restores seats and updates `payment_status` to `refunded` in PostgreSQL, without issuing a live Razorpay Refunds API payout call.

---

## Live Links

- **Frontend (Vercel):** https://event-ticket-booking-system-teal.vercel.app
- **Backend API (Render):** https://event-ticket-booking-system-l4fh.onrender.com

---

## My AI Usage

- **AI Assistants Used:** **Google Antigravity** and **Claude** were used across architecture planning, TDD Red-Green-Refactor implementation, concurrency proof generation, UI refactoring, and technical documentation.
- **Workflow & Verification:** Work was organized into structured tickets (`TICKET 00` through `TICKET 19`), where every backend change was driven by failing PostgreSQL tests first and every frontend change was verified against Vitest, ESLint, and Vite production builds.
- **Prompt Archive:** Conversation history and prompt transcripts are preserved in [prompts/conversation-transcript.jsonl](prompts/conversation-transcript.jsonl).

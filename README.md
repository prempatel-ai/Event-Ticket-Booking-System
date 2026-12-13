<div align="center">

# EventHub

**Full-Stack Event Ticket Booking Platform & Venue Gate Operations Console**

Built with strict **Test-Driven Development (TDD)**, PostgreSQL-enforced invariants, atomic zero-oversell seat reservations, Razorpay checkout, Google Sign-In, and continuous QR gate check-in.

<p>
  <a href="https://event-ticket-booking-system-teal.vercel.app"><strong>Live Frontend</strong></a>
  &nbsp;·&nbsp;
  <a href="https://event-ticket-booking-system-l4fh.onrender.com/api/health"><strong>Live API Health</strong></a>
  &nbsp;·&nbsp;
  <a href="backend/README.md"><strong>Backend Docs</strong></a>
  &nbsp;·&nbsp;
  <a href="frontend/README.md"><strong>Frontend Docs</strong></a>
  &nbsp;·&nbsp;
  <a href="prompts/conversation-transcript.jsonl"><strong>Prompt Archive</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Django-5.2_LTS-092E20?style=flat-square&logo=django&logoColor=white" alt="Django 5.2 LTS" />
  <img src="https://img.shields.io/badge/DRF-3.18.3-A30000?style=flat-square&logo=django&logoColor=white" alt="DRF" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/React-18.3-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-6.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Razorpay-INR_Checkout-0C2451?style=flat-square&logo=razorpay&logoColor=3395FF" alt="Razorpay" />
  <img src="https://img.shields.io/badge/Tested_with-Pytest_%2B_Vitest-0A9EDC?style=flat-square" alt="Pytest + Vitest" />
</p>

</div>

---

## Product Showcase

### Attendee Experience

<table>
  <tr>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20222900.png" alt="Public Home Discovery" /><br />
      <sub><strong>Home Discovery</strong> — Featured marquee, category tabs &amp; city/date search</sub>
    </td>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20222948.png" alt="Event Detail and Cast" /><br />
      <sub><strong>Event Detail</strong> — Framed poster, official trailer button &amp; cast bios</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223016.png" alt="Cast and Venue Layout" /><br />
      <sub><strong>Cast &amp; Venue Layout</strong> — Performer avatars &amp; category seating map</sub>
    </td>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223121.png" alt="Seat Count Selector" /><br />
      <sub><strong>Seat Count Modal</strong> — Quick ticket quantity &amp; tier pricing</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223144.png" alt="Interactive Seat Grid" /><br />
      <sub><strong>Interactive Seat Selection</strong> — Live seat grid &amp; order summary</sub>
    </td>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223312.png" alt="Razorpay Payment Success" /><br />
      <sub><strong>Razorpay Checkout</strong> — Verified payment modal with HMAC-SHA256</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223334.png" alt="Booking Confirmed QR Pass" /><br />
      <sub><strong>Booking Confirmed</strong> — Scannable <code>EVT-XXXXXX</code> QR entry pass</sub>
    </td>
    <td width="50%" align="center">
      <img src="UI/users/Screenshot%202026-12-13%20223351.png" alt="My Bookings Dashboard" /><br />
      <sub><strong>My Bookings</strong> — Active/past/cancelled tabs, stats &amp; quick QR passes</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/login.png" width="60%" alt="Authentication" /><br />
      <sub><strong>Authentication</strong> — Email/password JWT login &amp; Google OAuth 2.0 Sign-In</sub>
    </td>
  </tr>
</table>

### Admin Operations Console

<table>
  <tr>
    <td width="50%" align="center">
      <img src="UI/admin/Screenshot%202026-12-13%20214317.png" alt="Admin Overview Dashboard" /><br />
      <sub><strong>Admin Overview</strong> — Live KPIs, 21-day booking trend &amp; gate readiness</sub>
    </td>
    <td width="50%" align="center">
      <img src="UI/admin/Screenshot%202026-12-13%20214446.png" alt="Admin Gate Check-In Scanner" /><br />
      <sub><strong>Gate Check-In</strong> — Continuous <code>jsQR</code> camera scanner &amp; live gate stats</sub>
    </td>
  </tr>
</table>

---

## Project Overview

EventHub delivers both a public attendee storefront and a staff operations console from a single cohesive system:

| Surface | Capabilities |
| --- | --- |
| **Attendee Experience** | Public event browsing without a login wall, city/category/date/price search, category-tailored checkout flows (Movies, Concerts, Comedy, Conferences, Sports, Theatre), Razorpay payment + direct free booking, scannable `EVT-XXXXXX` QR passes, wishlist, and self-service cancellation before start time. |
| **Admin Operations** | KPI analytics and 21-day booking trend charts, event creation/editing with `Calendar` date picker, image gallery + performer lineup management, featured marquee toggles, Razorpay payment/refund inspection, CSV exports, and continuous `jsQR` camera gate check-in. |

---

## Architecture

```mermaid
flowchart LR
    Browser["User & Admin Browser (React SPA on Vercel)"] -->|"HTTPS JSON + JWT"| API["Django + Gunicorn API (Render)"]
    API -->|"Atomic SQL + CHECK Constraints"| DB[("PostgreSQL 16")]
    API -->|"Orders API + HMAC-SHA256"| Razorpay["Razorpay Gateway"]
    API -->|"JWKS Verification"| Google["Google OAuth 2.0"]
```

### Key Engineering Guarantees

| Principle | Implementation |
| --- | --- |
| **Zero-Oversell Concurrency** | `BookingService.book` runs a single conditional `UPDATE ... SET seats_available = seats_available - N WHERE id = ? AND seats_available >= N AND starts_at > now` inside `transaction.atomic()`. PostgreSQL serializes row writes with zero Redis or application locks. |
| **Database-Enforced Invariants** | Real PostgreSQL `CHECK` and `UNIQUE` constraints enforce `seats_available >= 0`, `ticket_price >= 0`, `tickets >= 1`, `total_price = unit_price * tickets`, `(status = 'cancelled') = (cancelled_at IS NOT NULL)`, normalized event codes, and `Lower(email)` uniqueness. |
| **Clean Domain Layering** | Views stay thin; DRF serializers enforce strict types (`StrictIntegerField`, `AwareDateTimeField`, `StrictDateField`); framework-free `services/` own transactions; `selectors/` own read queries; `get_clock()` makes time-boundary tests deterministic. |
| **Unified Error Envelope** | Every `4xx`/`5xx` response returns `{ "error": { "code", "message", "fields"? } }`. |

Deep dives: [Backend Architecture & API](backend/README.md) · [Frontend SPA & UI Guide](frontend/README.md)

---

## Tech Stack

| Layer | Technologies & Pinned Versions |
| --- | --- |
| **Backend** | Python `3.13.9`, Django `5.2.20`, DRF `3.18.3`, SimpleJWT `5.5.1`, `PyJWT` `2.15.1`, `cryptography` `51.0.1`, `gunicorn` `27.0.1`, `whitenoise` `6.12.0` |
| **Database** | PostgreSQL `16`, `psycopg[binary]` `3.3.10`, `dj-database-url` `3.1.2` |
| **Frontend** | React `18.3.1`, Vite `6.4.6`, Tailwind CSS `3.4.19`, React Router `6.30.6`, `@fontsource/inter` `5.3.1`, `react-day-picker` `10.0.2`, `qrcode` `1.5.4`, `jsqr` `1.4.0` |
| **Testing & Lint** | `pytest` `9.2.0`, `pytest-django` `4.14.0`, `pytest-cov` `7.1.0`, `ruff` `0.17.7`, Vitest `5.1.2`, Testing Library `16.3.3`, ESLint `9.39.5` |

---

## Local Setup (Backend)

<details>
<summary><strong>Click to expand backend setup commands (Docker Postgres + Django)</strong></summary>

1. Start PostgreSQL 16 via Docker Compose from the repository root:
   ```powershell
   docker compose up -d db
   ```
2. Create a Python 3.13 virtual environment, install dependencies, and copy `.env`:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements-dev.txt
   Copy-Item .env.example .env
   ```
3. Run migrations, seed the admin account and demo events, and start Django:
   ```powershell
   python manage.py migrate
   python manage.py seed_admin --email admin@example.com --password <your-password> --name Admin
   python manage.py seed_demo_events
   python manage.py runserver
   ```

</details>

---

## Local Setup (Frontend)

<details>
<summary><strong>Click to expand frontend setup commands (Node 24+ + Vite)</strong></summary>

1. Install dependencies inside `frontend/`:
   ```powershell
   cd frontend
   npm install
   Copy-Item .env.example .env
   ```
2. Start the Vite dev server on `http://localhost:5173`:
   ```powershell
   npm run dev
   ```
   By default `vite.config.js` proxies `/api` to Render (`VITE_API_PROXY_TARGET=http://localhost:8000` points to local Django).

</details>

---

## API Summary

All API endpoints omit trailing slashes (`APPEND_SLASH = False`).

<details>
<summary><strong>Click to expand endpoint reference table</strong></summary>

| Area | Endpoints | Auth |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/google` | Public |
| **Events (Read)** | `GET /api/events`, `GET /api/events/search`, `GET /api/events/{id}`, `GET /api/events/{id}/images`, `GET /api/events/{id}/lineup` | Public |
| **Events (Admin)** | `POST /api/events`, `PUT /api/events/{id}`, `DELETE /api/events/{id}`, `POST /api/events/{id}/add-seats`, `POST /api/events/{id}/check-in` | Staff (`is_staff`) |
| **Booking & Pay** | `POST /api/events/{id}/book`, `POST /api/events/{id}/payment/order`, `POST /api/events/{id}/payment/verify` | Authenticated |
| **My Bookings** | `GET /api/bookings/me`, `POST /api/bookings/{id}/cancel`, `GET /api/notifications/me` | Authenticated / Owner |
| **Admin Ops** | `GET /api/admin/bookings`, `GET /api/admin/activity`, `POST /api/admin/check-in`, `GET /api/admin/check-in/summary`, `GET /api/admin/payments/status` | Staff (`is_staff`) |

</details>

---

## Running Tests

| Scope | Commands |
| --- | --- |
| **Backend (`backend/`)** | `pytest -q` · `pytest tests/bookings/test_razorpay_api.py -q` · `python scripts/repeat_concurrency.py 20` · `ruff check .` · `python manage.py makemigrations --check --dry-run` |
| **Frontend (`frontend/`)** | `npm test` · `npm run lint` · `npm run build` |

---

## Test Report

- **Backend (`pytest` on PostgreSQL 16):** `140` passed across booking, Razorpay payment, and common suites (`6` passed in `tests/bookings/test_razorpay_api.py`); `ruff check` and `makemigrations --check --dry-run` exited with `0`.
- **Frontend (`vitest`, `eslint`, `vite build`):** Targeted user & admin Vitest suites (`HomePage`, `EventPage`, `CheckoutPage`, `BookingsPage`, `WishlistAndProfile`, `AdminLayout`, `ActivityPage`, `CheckInPage`, `App`) passed with `0` failures, `eslint` passed with `0` errors on all modified modules, and `npm run build` compiled `454` modules cleanly.

---

## Assumptions

1. **Public Event Browsing (CR-01):** `GET /api/events`, `GET /api/events/search`, and `GET /api/events/{id}` are public for frictionless discovery; booking, My Bookings, and admin mutations still require JWT.
2. **Event Deletion Policy:** `DELETE /api/events/{id}` uses `PROTECT` foreign keys and returns `409 event_has_bookings` when bookings exist to preserve financial audit records.
3. **Seat Accounting:** Only `seats_available` is stored and updated solely via creation, `add-seats`, booking, and cancellation (`PUT` rejects `seats_available` with `400`).
4. **Payment Modes:** Paid events (`ticket_price > 0`) use Razorpay Orders + HMAC-SHA256 verification; free events (`ticket_price == 0`) book directly via `POST /api/events/{id}/book`.
5. **Currency & Time:** Datetimes are stored in UTC; Razorpay orders settle in `INR` (paise).

---

## Known Limitations

- **Render Free-Tier Cold Starts:** Idle Render web services spin down and take 30–60 seconds on the first request.
- **Ephemeral Media Storage:** Uploaded event gallery and performer photos stored on local container storage reset on Render redeploys unless backed by external object storage.
- **Refund Status Only:** Cancelling a Razorpay-paid booking restores seats atomically and sets `payment_status = "refunded"` in PostgreSQL without calling the live Razorpay Refunds payout API.

---

## Live Links

| Service | URL |
| --- | --- |
| **Frontend (Vercel)** | https://event-ticket-booking-system-teal.vercel.app |
| **Backend API (Render)** | https://event-ticket-booking-system-l4fh.onrender.com |

---

## My AI Usage

- **AI Assistants Used:** **Google Antigravity** and **Claude** for architecture design, TDD Red-Green-Refactor execution, PostgreSQL concurrency verification, UI refactoring, and documentation.
- **Verification Discipline:** Every backend feature was driven by failing PostgreSQL tests before implementation; frontend changes were gated on Vitest, ESLint (`max-lines-per-function <= 40`), and Vite production builds.
- **Prompt Archive:** Conversation history is stored in [prompts/conversation-transcript.jsonl](prompts/conversation-transcript.jsonl).

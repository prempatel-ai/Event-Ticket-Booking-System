# Project Documentation: Event Ticket Booking System

Source of truth: `docs/assessment.md`. If anything here conflicts with it, the assessment wins. Log the conflict in `docs/memory.md` and stop that task.

## 1. What we are building
A full-stack Event Ticket Booking System for a TDD kata.
- Users register and log in (JWT), browse and search upcoming events, book tickets, view and cancel their bookings.
- Admins (`is_staff`) create, update and delete events and add seats.
- Priority order: correctness (no overselling, business rules) > visible TDD history > clean architecture > UX polish > extras (none planned).

## 2. Locked stack (do not change without user approval)
| Area | Choice |
|---|---|
| Backend | Python, Django 5.2 LTS, Django REST Framework |
| Auth | JWT via djangorestframework-simplejwt (access + refresh) |
| Database | PostgreSQL 16 (local via Docker Compose; production on Render free Postgres) |
| Frontend | React (Vite, JavaScript/JSX), Tailwind CSS 3.x, HTML5/CSS3, React Router |
| Tests | Backend: pytest, pytest-django, pytest-cov. Frontend: Vitest + React Testing Library |
| Deploy | Frontend on Vercel, backend on Render |
| Payments | Razorpay Orders API + HMAC-SHA256 (`INR` checkout for paid events; free events book directly) |
| Not used | Redis, Celery, rate limiting |

Backend support libs: psycopg 3 (binary), dj-database-url, django-cors-headers, gunicorn, whitenoise, python-dotenv, PyJWT, cryptography.
Frontend support libs: `@fontsource/inter` (self-hosted Inter font), React Router 6, Tailwind CSS 3.4 (preflight disabled for admin pixel parity), `qrcode`, `jsqr`, `react-day-picker`. Admin UI uses extracted line icons (`src/ui/Icon.jsx`) rather than `lucide-react`. Dev-only parity tools: `@playwright/test`, `pixelmatch`, `pngjs`. No UI kit, no axios (use a small fetch wrapper).

## 3. Repository layout
```
/
  README.md                  # final deliverable, built up over time
  docker-compose.yml         # local Postgres only
  render.yaml                # Render blueprint (backend + DB)
  docs/                      # all planning docs (this folder)
  prompts/                   # unedited AI chat exports (user adds these)
  backend/
    manage.py  requirements.txt  pytest.ini  build.sh  .env.example
    config/                  # settings.py, urls.py, wsgi.py
    apps/
      common/                # clock, exceptions, error handler, validators, permissions
      accounts/              # User model, register/login/refresh, seed_admin command
      events/                # Event model, selectors, services, serializers, views
      bookings/              # Booking model, services, serializers, views
    tests/                   # mirrors apps/, plus tests/concurrency/
  frontend/
    index.html  vite.config.js  tailwind.config.js  vercel.json  .env.example
    src/  api/ context/ hooks/ components/ pages/ lib/ test/
```

## 4. Environment variables
Backend (`backend/.env`, see `.env.example`):
| Name | Purpose | Default |
|---|---|---|
| `SECRET_KEY` | Django secret (`>=32` chars, non-insecure in prod) | dev-only fallback when `DEBUG=True` |
| `DEBUG` | `True` locally (in `.env.example`), `False` in prod | `False` |
| `ALLOWED_HOSTS` | comma separated hostnames (+ `RENDER_EXTERNAL_HOSTNAME`) | `""` |
| `CSRF_TRUSTED_ORIGINS` | comma separated HTTPS origins (+ `RENDER_EXTERNAL_URL`) | `""` |
| `DATABASE_URL` | Postgres URL (required) | `postgres://tickets:tickets@localhost:5432/tickets` (in `.env.example`) |
| `DB_SSL_REQUIRE` | `True` on Render | `False` |
| `DB_CONN_MAX_AGE` | persistent DB connection seconds (`CONN_HEALTH_CHECKS` if `>0`) | `0` |
| `CORS_ALLOWED_ORIGINS` | comma separated frontend origins (no wildcard) | `""` (`http://localhost:5173` in `.env.example`) |
| `SECURE_SSL_REDIRECT` | redirect HTTP to HTTPS when `DEBUG=False` | `True` (when `DEBUG=False`) |
| `SECURE_HSTS_SECONDS` | HSTS max-age when `DEBUG=False` (no subdomains/preload) | `3600` (when `DEBUG=False`) |
| `JWT_ACCESS_MINUTES` | access token lifetime | `60` |
| `JWT_REFRESH_DAYS` | refresh token lifetime | `7` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | used by `seed_admin` | none |
| `SEED_DEMO_DATA` | run `seed_demo_events` during `build.sh` when `true` | `false` |
| `LOG_LEVEL` | console stdout log level | `INFO` |
| `PYTHON_VERSION` | Render Python runtime version (in `render.yaml`) | `3.13.9` |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID for Sign-In | `""` |
| `RAZORPAY_KEY_ID` | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) | `""` |
| `RAZORPAY_KEY_SECRET` | Razorpay Key Secret for order creation and HMAC verification | `""` |
| `DISABLE_DOTENV` | tests only: skip loading `backend/.env` when truthy | `False` |

Frontend (`frontend/.env`): `VITE_API_MODE` (`live` or `mock`, default `live`), `VITE_API_BASE_URL` (backend origin without trailing slash), `VITE_CURRENCY` (default `INR`), `VITE_GOOGLE_CLIENT_ID` (optional Google OAuth Web Client ID).

## 5. Local setup (becomes README content)
```
docker compose up -d db
cd backend
python -m venv .venv
# bash:        source .venv/bin/activate
# PowerShell:  .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env        # PowerShell: copy .env.example .env
python manage.py migrate
python manage.py seed_admin --email admin@example.com --password <pw> --name Admin
python manage.py seed_demo_events     # optional demo data
python manage.py runserver            # http://localhost:8000

cd frontend
npm install
npm run dev                            # http://localhost:5173
```
Tests: `cd backend && pytest --cov=apps --cov-report=term-missing` and `cd frontend && npm test`.

## 6. Requirement traceability
| Assessment requirement | Implemented in | Proven by |
|---|---|---|
| Register / login, JWT | `apps/accounts` | `tests/accounts/` |
| Event CRUD, admin only writes | `apps/events` | `tests/events/test_event_write_api.py` |
| List upcoming, search (public GET, CR-01) | `apps/events/selectors.py`, `apps/events/views.py` | `tests/events/test_event_list_api.py`, `test_event_search_api.py` |
| Book tickets, seats decrease | `apps/bookings/services/booking_service.py` | `tests/bookings/test_booking_service.py`, `test_book_api.py` |
| Add seats (admin) | `apps/events/services/event_service.py` | `tests/events/test_add_seats.py` |
| My bookings, cancel | `apps/bookings` | `tests/bookings/test_cancel_*.py`, `test_my_bookings_api.py` |
| Unique event code | model constraint + serializer | `test_event_model.py`, `test_event_write_api.py` |
| Ticket count validation | strict int field | `test_ticket_count_validation.py` |
| No past events | booking service + clock | `test_booking_service.py` |
| Booking record + price snapshot | `Booking` model | `test_booking_model.py`, `test_book_api.py` |
| Cancellation rules | cancel service | `test_cancel_service.py` |
| No overselling | atomic conditional UPDATE + DB CHECK | `tests/concurrency/` |
| SPA with all listed screens | `frontend/src` | Vitest suites + screenshots |

## 7. Assumptions (must be listed in README)
1. Admin = `is_staff`, created by `seed_admin`. Registration always creates a normal user.
2. Event browsing (`GET /api/events` and `GET /api/events/search`) is public (owner change CR-01, deviating deliberately from the assessment heading "Events (Protected)"). Booking (`POST /api/events/{id}/book`), `My Bookings`, and all admin event writes still require a valid JWT; anonymous users clicking Book are sent to `/login`.
3. "Upcoming" = `starts_at > now`. An event is "started" when `starts_at <= now`. Same cutoff for booking and cancelling.
4. `GET /api/events` and search return upcoming events only unless `include_past=true`.
5. `seats_available` is set on create only. Update (PUT) rejects it. It changes only via add-seats, booking and cancellation. This avoids lost updates.
6. Event code is auto-generated from the event name when omitted on create, or normalized (trimmed, uppercased) and checked for uniqueness when supplied; the UI treats it as immutable while the API keeps accepting `code` on create and update per the assessment's duplicate-code rule.
7. Deleting an event is blocked (409) if it has any booking, including cancelled ones, to keep booking history.
8. Category is a fixed set (`concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`). The assessment says "e.g.".
9. Admins may book. A user may book the same event more than once (separate bookings). No per-booking maximum other than seats available.
10. All times stored in UTC. API requires timezone-aware ISO 8601. Frontend displays local time.
11. Creating or updating an event with a start time in the past is allowed (the assessment has no rule). Such events appear only with `include_past=true`.
12. One currency, shown via `VITE_CURRENCY` (default USD). Prices are stored as decimals with 2 places.
13. Event gallery images (max 6 per event, JPG/PNG/WebP up to 5 MB) and lineup performer photos are stored as `bytea` in PostgreSQL (`EventImage` and `EventPerformer`) so media survives ephemeral Render web-service restarts without external object storage.

## 8. Known limitations (must be listed in README)
- No pagination on event lists.
- Render free Postgres expires after about 30 days; free web service cold-starts after inactivity.
- Search uses `ILIKE` without a trigram index; fine for this scale.
- Tokens are stored in `localStorage` (simple, exposed to XSS); a production system would prefer httpOnly cookies.
- No rate limiting, email verification, or password reset.
- Redis caching would be the next step under heavy read load; not needed for correctness.

## 9. Deliverables checklist
- [ ] Public repo with Red-Green-Refactor history and `Co-authored-by` trailers
- [ ] README: explanation, setup (backend + frontend), screenshots, test report, "My AI Usage", assumptions, limitations, demo admin credentials, live links
- [ ] `prompts/` with every AI session, exactly as exported, tool named (user does this; includes the planning sessions)
- [ ] Live frontend (Vercel) and backend (Render) links, tested end to end

# Admin API Contract

This document defines the frontend-to-backend contract declared in `frontend/src/api/types.js` and implemented by `frontend/src/api/mockAdminApi.js`.

## 1. View-Models

- **`AdminEvent`**: `id`, `code`, `name`, `initials`, `category`, `venue`, `city`, `state`, `description`, `streetAddress`, `startsAt` (ISO UTC), `dayLabel` (`"Today"` only when same UTC day and started, else `"12 Dec"`), `timeLabel` (`"7:00 PM"`), `price`, `priceLabel` (`"₹1,200"`), `seatsLeft`, `capacity`, `status` (`upcoming | started | sold_out | past | draft`), `bookingsTotal`, `isDraft`, `coverImage`, `performerCount`.
- **`EventCounts`**: `{ all, upcoming, sold_out, started, past }` (computed after `search` and `category` filters, ignoring `status`).
- **`OverviewData`**: `{ mobileDateLabel, stats[4], weeklyBookings, happeningNow, activitySummary, activity[] }`.
- **`ApiError`**: `{ status, code, message, fields }` matching `docs/api.md` section 2 (`validation_error`, `not_found`, `event_has_bookings`, `not_enough_seats`).

## 2. Adapter Methods

| Method | Signature | Rules & Errors |
|---|---|---|
| `adminApi.overview()` | `() => Promise<OverviewData>` | Returns dashboard KPIs, weekly series, happening-now gate summary, and activity feed |
| `adminApi.events.list(params)` | `({ search?, category?, status?, sort?, now? }) => Promise<AdminEvent[]>` | Case-insensitive match on name/venue/city/code; sorts (`date_asc` default puts `past` last) |
| `adminApi.events.counts(params)` | `({ search?, category?, now? }) => Promise<EventCounts>` | Respects `search` + `category`, ignores `status` |
| `adminApi.events.get(id, now?)` | `(id) => Promise<AdminEvent>` | `404 not_found` if missing |
| `adminApi.events.update(id, payload, now?)` | `(id, payload) => Promise<AdminEvent>` | Full replace of editable fields; never modifies `seatsLeft` or `code`; `400 validation_error` with `fields` |
| `adminApi.events.addSeats(id, n, now?)` | `(id, n) => Promise<AdminEvent>` | Positive integer `n`; increments `seatsLeft` and `capacity`; recomputes `status` |
| `adminApi.events.removeSeats(id, n, now?)` | `(id, n) => Promise<AdminEvent>` | Used only by Undo; `409 not_enough_seats` if `seatsLeft - n < 0` |
| `adminApi.events.remove(id)` | `(id) => Promise<void>` | `409 event_has_bookings` if `bookingsTotal > 0` |
| `adminApi.events.exportCsv(params)` | `({ search?, category?, status?, sort?, now? }) => Promise<string>` | RFC-4180 escaped CSV (`Code,Name,Category,Venue,City,State,Starts at,Price,Seats left,Capacity,Status`), no BOM |

## 3. Backend Gaps (for later backend tickets)

| Contract Feature | Current Backend Status | Gap to Implement Later |
|---|---|---|
| Admin events list (`capacity`, `bookingsTotal`, `status`, sort, pagination) | Public `/api/events` stores only `seats_available` | Add admin list endpoint with computed `bookingsTotal`, `capacity`, server-side status filter (`PAST_AFTER_HOURS = 24`), sort, and pagination |
| `EventCounts` per status | Missing | Add `/api/admin/events/counts` |
| `OverviewData` & weekly series | Missing | Add `/api/admin/overview` aggregating bookings, seats sold, and daily series |
| Activity feed (`/admin/activity`) | Missing | Add audit/activity log model & endpoint |
| `removeSeats` (Undo) | Only `/add-seats` exists | Add guarded decrement endpoint returning `409 not_enough_seats` |
| `isDraft` (draft/publish) | Missing | Add `is_draft` boolean & publish transition if owner approves |
| Images & lineup in Edit drawer | Endpoints exist (`/images`, `/lineup`) | Wire upload/management modal in Ticket 12 |
| Bookings admin list & Gate check-in | Missing | Planned for Tickets 12–14 |

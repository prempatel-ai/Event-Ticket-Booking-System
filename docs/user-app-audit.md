# User App Audit (Ticket 12 / CR-05)

## Scope
Audited `frontend/src/user/`, `frontend/src/api/httpClient.js`, `frontend/src/routes.jsx`, and `frontend/vite.config.js`.

## Root Causes Found
1. **Static/mock data in `src/user/api/userApi.js`**:
   - Contained `SEED_EVENTS`, `SEED_BOOKINGS`, `SEED_PROFILE`, and `CATEGORY_IMAGE` stock-photo URLs with a `mock` fallback mode.
   - Included unsupported `MovieSeatsPage`, `RazorpayModal` (fake modal), `UserProfilePage` (fake phone/default city), `CityPickerModal`, `HeroCarousel`, `BookDialog`, and a hard-coded `"AK"` avatar + dead `"Help center"` link.
2. **Session and auth bugs in `src/api/httpClient.js`**:
   - Unconditionally attached `Authorization: Bearer <token>` on every request including public reads (`GET /api/events`, `GET /api/events/search`), causing stale/expired tokens to fail public browsing with 401 `invalid_token`.
   - Had no refresh-token storage or 401 single-flight `POST /api/auth/refresh` recovery.
3. **Routing and proxy config**:
   - `src/routes.jsx` wired `/events/:id/seats` (`MovieSeatsPage`) and `/profile` (`UserProfilePage`), lacked `/events/:id`, `/checkout/:id`, `/bookings/:id`, and had no `RequireAuth` / `RequireAdmin` guards.
   - `vite.config.js` hardcoded `https://event-ticket-booking-system-l4fh.onrender.com` as the `/api` proxy target instead of reading `VITE_API_PROXY_TARGET` (default `http://localhost:8000`).

## Actions Taken
- Removed the legacy `frontend/src/user/` directory in full to rebuild cleanly against the live Django API.
- Parameterized `vite.config.js` proxy target via `VITE_API_PROXY_TARGET` (default `https://event-ticket-booking-system-l4fh.onrender.com`).
- Rebuilding `src/api/http.js`, `src/auth/*`, `src/user/*`, and `src/routes.jsx` using shared `src/ui/` primitives and EventHub tokens.

## Logout Root Causes (Ticket 13 / CR-06)
1. **Protected-route bounce**: Calling `logout()` while on `/bookings`, `/checkout/*`, or `/admin/*` cleared `session`, causing `RequireAuth`/`RequireAdmin` to immediately redirect to `/login?next=...` instead of `/`. Fixed `AccountMenu` to navigate to `/` when logging out from a protected route.
2. **Keyboard & menu order**: `Menu` closed before invoking `item.onSelect()`, and `useMenu` lacked `Home`/`End` keyboard navigation. Fixed `Menu` to invoke `item.onSelect()` before closing and added `Home`/`End` support in `useMenu`.

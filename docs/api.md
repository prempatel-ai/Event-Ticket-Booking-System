# api.md: API Contract

Base path `/api`. JSON only. No trailing slashes (`APPEND_SLASH = False`; routes defined without them). Auth header: `Authorization: Bearer <access>`. All endpoints need a valid access token except register, login, refresh, `GET /api/events`, and `GET /api/events/search`. Missing tokens on those public event reads are treated as anonymous; sending an invalid or expired token still returns 401 `invalid_token`.

## 1. Conventions
- Times: ISO 8601 with timezone, UTC in responses (`2027-03-01T18:30:00Z`). Input must include an offset or `Z`. A naive datetime gives 400.
- Money: decimal strings with 2 places (`"49.99"`).
- Integers in request bodies must be JSON integers (see 6).
- Unknown query params are ignored. Unknown body fields are ignored, except `seats_available` on PUT (400) and `is_staff` anywhere (ignored, never applied).

## 2. Error envelope (all non-2xx)
```json
{ "error": { "code": "validation_error", "message": "Human readable summary.", "fields": { "tickets": ["Must be a whole number of at least 1."] } } }
```
- `fields` appears only for `validation_error`. Non-field errors use the key `non_field_errors`.
- `message` is safe to show to users. Codes are stable and used by the frontend.

| HTTP | code | When |
|---|---|---|
| 400 | `validation_error` | any invalid input, including duplicate event code (`fields.code`) |
| 400 | `payment_verification_failed` | Razorpay HMAC-SHA256 signature verification failed |
| 401 | `not_authenticated` | no token |
| 401 | `invalid_token` | bad or expired token |
| 401 | `invalid_credentials` | login failed |
| 401 | `invalid_google_token` | Google ID token verification failed |
| 403 | `permission_denied` | not staff, or cancelling someone else's booking |
| 404 | `not_found` | event/booking/route not found |
| 405 | `method_not_allowed` | wrong HTTP method |
| 409 | `not_enough_seats` | tickets exceed seats available (incl. sold out) |
| 409 | `event_started` | booking or cancelling when `starts_at <= now` |
| 409 | `already_cancelled` | cancelling a cancelled booking |
| 409 | `event_has_bookings` | deleting an event that has any booking |
| 500 | `server_error` | unexpected |
| 502 | `payment_gateway_error` | Razorpay Orders API unreachable or returned an error |
| 503 | `google_not_configured` | `GOOGLE_CLIENT_ID` is not set |
| 503 | `google_unavailable` | Google JWKS key fetch failed |
| 503 | `payment_not_configured` | `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` is not set |

## 3. Auth
### POST /api/auth/register  (public) -> 201
Body: `{ "name": "Ada Lovelace", "email": "ada@example.com", "password": "S3curePass!" }`
Rules: name 1 to 150 chars; email valid, unique case-insensitively, stored lowercase; password passes Django validators (min 8, not common, not numeric only).
Response: `{ "user": { "id": 1, "name": "Ada Lovelace", "email": "ada@example.com", "is_staff": false }, "access": "...", "refresh": "..." }`
Errors: 400 (`fields.email` "already registered", weak password, missing fields).

### POST /api/auth/login  (public) -> 200
Body: `{ "email": "...", "password": "..." }`. Response same shape as register. Wrong email or password: 401 `invalid_credentials` with the same message for both. Inactive user: 401 `invalid_credentials`.

### POST /api/auth/refresh  (public) -> 200
Body: `{ "refresh": "..." }`. Response: `{ "access": "..." }`. Invalid/expired: 401 `invalid_token`.

### POST /api/auth/google  (public) -> 200
Body: `{ "id_token": "..." }` (non-empty string, max 4096 chars). Verifies Google ID token (RS256, `aud`, `iss`, `exp`/`iat` with 10s leeway, `email_verified: true`), links or creates user (never staff), returns `{ "user", "access", "refresh" }`. Errors: 400 `validation_error`, 401 `invalid_google_token` or `invalid_credentials` (inactive), 503 `google_not_configured` / `google_unavailable`.

## 4. Events
Event object:
```json
{ "id": 7, "code": "LR-7K3Q", "name": "Laugh Riot Live", "description": "An evening of live stand-up.",
  "venue": "Comedy Cellar Hall", "street_address": "12 MG Road", "city": "Pune", "state": "Maharashtra",
  "category": "comedy", "starts_at": "2027-03-01T18:30:00Z", "ticket_price": "899.00",
  "seats_available": 250, "has_started": false, "is_sold_out": false }
```
`has_started` and `is_sold_out` are computed with the server clock. `category` is one of `concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`.

### GET /api/events -> 200 (array)
Query: `include_past` (`true`/`false`, default `false`). Upcoming means `starts_at > now`. Order: `starts_at` ascending, then `id`. Invalid `include_past` value: 400.

### GET /api/events/search -> 200 (array)
Query (all optional, combinable, ANDed; blank values treated as not provided):
| Param | Meaning |
|---|---|
| `name` | case-insensitive contains (max 200 chars after trim) |
| `venue` | case-insensitive contains (max 200 chars after trim) |
| `city` | case-insensitive exact match (max 100 chars after trim) |
| `q` | case-insensitive contains across `name`, `venue`, or `city` (max 200 chars after trim) |
| `category` | exact, must be a valid category else 400 |
| `date_from` | strict `YYYY-MM-DD`, inclusive, event day in UTC (`starts_at >= date_from 00:00Z`) |
| `date_to` | strict `YYYY-MM-DD`, inclusive (`starts_at < date_to + 1 day 00:00Z`) |
| `min_price`, `max_price` | decimals (>= 0, max 12 digits total, max 2 decimals), inclusive |
| `include_past` | as above (`true`/`false`; blank treated as omitted) |
400 when a value is malformed, `date_from > date_to` (`fields.date_to`: `"Must not be before date_from."`), `min_price > max_price` (`fields.max_price`: `"Must not be less than min_price."`), or a price is negative. Same ordering and event shape as the list. Route must be matched before `/api/events/<id>`.

### GET /api/events/{id} -> 200
Public event detail returning the event object fields followed by `lineup` (ordered array of performer objects). Unknown, non-integer, or out-of-range IDs return 404. Invalid/expired token still returns 401 `invalid_token`.

### POST /api/events  (admin) -> 201
Body: required `{ "name", "venue", "category", "starts_at", "ticket_price", "seats_available" }`; optional `{ "code", "description", "street_address", "city", "state", "lineup" }`. Returns the event detail object (with `lineup`).
Validation: `code` optional (when omitted, auto-generated as `<PREFIX>-<4 chars>` from `name`; when supplied, trimmed, uppercased, 1 to 32 chars, unique with 400 `fields.code` "An event with this code already exists." across case/whitespace variants); `name`/`venue` 1 to 200 chars after trim; `description` 0 to 500 chars after trim (preserves inner newlines, default `""`); `street_address` 0 to 200 chars after trim (default `""`); `city`/`state` 0 to 100 chars after trim (default `""`); `lineup` optional array of up to 12 `{ "name", "role", "description" }` objects (`name` required 1..150, `role` optional default `performer`, `description` optional <= 160); text fields reject `null`, NUL bytes, and lone surrogates; `category` valid (`concert`, `conference`, `sports`, `theatre`, `comedy`, `movie`); `starts_at` timezone-aware; `ticket_price` >= 0 with at most 2 decimals and at most 8 integer digits; `seats_available` strict integer, 0 to 1,000,000.

Admin write check order: authentication (401) -> permission (403) -> resource existence (404, for ID routes) -> body validation (400). A non-admin never learns whether an event ID exists, and `PUT /api/events/{id}` or `POST /api/events/{id}/add-seats` on an unknown ID returns 404 even when the body is invalid.

### PUT /api/events/{id}  (admin) -> 200
Full replace of `name, venue, category, starts_at, ticket_price` (required) plus `description, street_address, city, state` (optional, omitted fields reset to `""`). `code` is optional (omitted keeps the current code; supplied validates uniqueness excluding the event itself). `lineup` is optional: omitting `lineup` leaves the stored lineup unchanged; supplying an array (including `[]`) replaces it completely in array order inside the same transaction. Body containing `seats_available` -> 400 `fields.seats_available` "Cannot be changed here. Use add-seats." Own code unchanged is fine. Changing price never alters existing bookings. Returns the event detail object. 404 if missing.

### DELETE /api/events/{id}  (admin) -> 204
409 `event_has_bookings` if any booking (any status) references it. 404 if missing.

### POST /api/events/{id}/add-seats  (admin) -> 200
Body: `{ "seats": 50 }` strict integer 1 to 1,000,000. Atomic increment. Returns the updated event object. 404 if missing.

### Event Images (`GET` public, writes admin)
- `GET /api/events/{id}/images` -> 200 array of `{ "id", "content_type", "filename", "size_bytes", "is_cover", "sort_order", "url" }` (ordered by `sort_order, id`).
- `POST /api/events/{id}/images` (admin, `multipart/form-data` field `image`) -> 201 image metadata. Accepts JPG, PNG, or WebP magic bytes up to 5 MB; max 6 images per event. First image becomes cover (`is_cover: true`).
- `GET /api/events/{id}/images/{image_id}` -> 200 raw image bytes (`Content-Type` + `Cache-Control`). 404 if missing or belongs to another event.
- `POST /api/events/{id}/images/{image_id}/cover` (admin) -> 200 updated image metadata with `is_cover: true`.
- `DELETE /api/events/{id}/images/{image_id}` (admin) -> 204. Deleting cover promotes the next remaining image.

### Event Lineup (`GET` public, writes admin)
- `GET /api/events/{id}/lineup` -> 200 array of `{ "id", "name", "role", "short_description", "has_photo", "photo_url", "sort_order" }`.
- `POST /api/events/{id}/lineup` (admin, JSON or multipart) -> 201. `name` (1..150), `role` (`headliner`, `opening_act`, `guest`, `host`, `speaker`, `performer`), optional `short_description` (<=160), optional `photo` (JPG/PNG/WebP <= 5 MB).
- `PUT /api/events/{id}/lineup/{performer_id}` (admin, JSON or multipart) -> 200. Full replace of text fields; optional `photo` replaces photo, `remove_photo: true` clears it.
- `DELETE /api/events/{id}/lineup/{performer_id}` (admin) -> 204.
- `GET /api/events/{id}/lineup/{performer_id}/photo` -> 200 raw image bytes or 404 when absent.

## 5. Bookings
Booking object:
```json
{ "id": 31, "reference": "EVT-8F3K2A", "event": { "id": 7, "code": "ROCK-2027", "name": "Rock Night", "venue": "City Arena", "starts_at": "2027-03-01T18:30:00Z" },
  "tickets": 2, "unit_price": "49.99", "total_price": "99.98", "status": "confirmed",
  "booked_at": "2026-12-11T10:15:00Z", "cancelled_at": null, "can_cancel": true }
```
`can_cancel` = `status == confirmed` and event not started (server clock).

### POST /api/events/{id}/book  (any authenticated user) -> 201
Body: `{ "tickets": 2 }`. Returns the booking object. Check order: validate body (400) -> event exists (404) -> started (409 `event_started`) -> seats (409 `not_enough_seats`). Failure never changes seats and never creates a booking.

### GET /api/bookings/me -> 200 (array)
Own bookings only, newest first (`booked_at` desc, `id` desc), includes cancelled.

### POST /api/bookings/{id}/cancel  -> 200
No body. Returns the updated booking (`status: cancelled`, `cancelled_at` set, `can_cancel: false`). Check order: exists (404) -> owner (403) -> already cancelled (409 `already_cancelled`) -> event started (409 `event_started`). Seats are restored in the same transaction.

## 6. Strict integer rule (tickets, seats)
Accept only a JSON integer: reject `0` (for tickets/seats), negatives, `1.5`, `2.0`, `"2"`, `true`, `false`, `null`, arrays, objects, and missing field. Implementation must check `type(value) is int` because `bool` is a subclass of `int`. Tickets: 1 to 2,147,483,647 (above that: 400). Validator messages: `"Must be a whole number."`, `"Must be at least N."`, `"Must be at most N."`. Over the seat count is a 409, not a 400.

## 7. Endpoint permission matrix
| Endpoint | anon | user | admin |
|---|---|---|---|
| register, login, refresh, google | ok | ok | ok |
| GET events, event detail, search, images, lineup, photos | ok (invalid token -> 401) | ok | ok |
| POST/PUT/DELETE events, add-seats, images, lineup | 401 | 403 | ok |
| POST book | 401 | ok | ok |
| GET bookings/me | 401 | ok | ok |
| POST cancel | 401 | owner only (else 403) | owner only (else 403) |
| POST `/api/events/{id}/payment/order` | 401 | 200 (paid events) | 200 (paid events) |
| POST `/api/events/{id}/payment/verify` | 401 | 201 / 200 (idempotent) | 201 / 200 (idempotent) |
| GET `/api/admin/payments/status` | 401 | 403 | 200 |

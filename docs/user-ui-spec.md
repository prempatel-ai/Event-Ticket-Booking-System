# user-ui-spec.md: User App Visual and Interaction Spec (CR-05)

## 1. Visual Direction
- Shares the **EventHub** token palette (`bg-bg`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-brand`, `font-sans` Inter) and shared primitives (`src/ui/*`) with the admin console.
- **D5 (Skeleton loading)**: `Skeleton`, `SkeletonText`, and `SkeletonGroup` use an opacity-only pulse (`skeleton-pulse`: `1 -> 0.5 -> 1`, 1.4s ease-in-out) with `motion-reduce:animate-none`. No gradient shimmer.
- **D6 (Google Sign-In)**: Uses Google Identity Services (`https://accounts.google.com/gsi/client`) when `VITE_GOOGLE_CLIENT_ID` is set, posting `{ id_token }` to `POST /api/auth/google`. No client secret is used.
- **Category parity**: `movie` is an official backend `Category` choice (`backend/apps/events/constants.py`, CR-02) and is kept across frontend and backend, enforced by `categories.test.js`.
- Restrained typographic hierarchy: no stock photos, no auto-advancing carousels, no gradients, no decorative status dots, no emojis, and no native `<select>` elements in public browsing chrome.
- Event poster tiles (`EventImage`) render category label and 2-letter event initials on subtle surface tints (raw event codes appear only on `/events/:id`).

## 2. Routes and Guards
| Route | Page | Access |
|---|---|---|
| `/` | `HomePage` | Public (`auth: "none"`) |
| `/events/:id` | `EventPage` | Public (`auth: "none"`) |
| `/login`, `/register` | `AuthPage` | Public (safe `?next=` redirect) |
| `/checkout/:id` | `CheckoutPage` | `RequireAuth` |
| `/bookings` | `BookingsPage` | `RequireAuth` |
| `/bookings/:id` | `BookingConfirmedPage` | `RequireAuth` |
| `/admin/*` | Admin console | `RequireAdmin` |

## 3. Core Flows
1. **Anonymous Browsing**: `/` loads `GET /api/events` or `GET /api/events/search` without sending an `Authorization` header. City preference persists in `localStorage` (`eventhub.city`).
2. **Event Detail**: Clicking any `EventCard` opens `/events/:id` (`GET /api/events/{id}`) showing description, ordered text-only lineup (`LineupList`), venue (`VenueBlock`), and `TicketBox` stepper.
3. **Auth & Checkout**: Clicking `Book tickets` while anonymous redirects to `/login?next=/checkout/:id?tickets=n`; signed-in users go straight to `/checkout/:id`. Confirming calls `POST /api/events/{id}/book` and opens `/bookings/:id` displaying the `EVT-XXXXXX` reference.
4. **My Bookings**: `/bookings` lists user bookings newest first (`GET /api/bookings/me`) with real-time cancellation (`POST /api/bookings/{id}/cancel`) via `CancelBookingModal`.

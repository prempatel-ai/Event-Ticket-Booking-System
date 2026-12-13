# ui.md: Component and Page Spec

Visual rules are in `docs/design.md`, behavior in `docs/ux.md`, data shapes in `docs/api.md`. This file defines what to build. JavaScript + JSX, function components, hooks, Tailwind utility classes using the design tokens. Add PropTypes only if cheap; otherwise document props with JSDoc.

## 1. Routes
| Path | Page | Guard |
|---|---|---|
| `/admin` | `OverviewPage` (placeholder in Ticket 10) | none yet (auth guard added on backend integration) |
| `/admin/events` | `EventsPage` (placeholder) | none yet |
| `/admin/bookings` | `BookingsPage` (placeholder) | none yet |
| `/admin/check-in` | `CheckInPage` (placeholder) | none yet |
| `/login` | LoginPage (public app, pending design) | redirect to `/` if logged in |
| `/register` | RegisterPage (public app, pending design) | redirect to `/` if logged in |
| `/` | Redirects to `/admin` in Ticket 10 (public EventsPage pending design) | public |
| `/bookings` | MyBookingsPage (public app, pending design) | ProtectedRoute |
| `*` | NotFoundPage | none |

> Admin layout (`AdminLayout`, `Sidebar`, `Topbar`, `MobileHeader`, `MobileTabBar`) and shared primitives in `frontend/src/ui/` follow [docs/admin-ui-spec.md](admin-ui-spec.md). The public user app follows [docs/user-ui-spec.md](user-ui-spec.md).

## 2. Pages
- **LoginPage / RegisterPage**: centered card, product name above, form, link to the other page. Uses `Input`, `Button`, `ErrorBanner`. On success calls `AuthContext.login/register` then navigates to the `from` location or `/`.
- **EventsPage**: header (title, admin "New event" button), `EventFilters`, then `EventGrid`. Owns filter state (synced to URL query string so refresh keeps filters), fetches via `useEvents(filters)`, owns open/close state of Book, EventForm, AddSeats and ConfirmDelete dialogs.
- **MyBookingsPage**: header, `BookingList`. Fetches via `useBookings()`. Owns cancel confirm dialog state.
- **NotFoundPage**: short message and link home.

## 3. Layout and shared components
| Component | Props | Notes |
|---|---|---|
| `AppShell` | children | top bar + `<main>` max-w 1200; skip link "Skip to content" |
| `NavBar` | none | uses `useAuth()`; shows "Log in" and "Sign up" when anonymous, or links + admin badge + Log out when authenticated |
| `ProtectedRoute` | children | redirects to `/login` with `from` state |
| `Button` | `variant` primary/secondary/danger/ghost, `size`, `loading`, `disabled`, `icon`, rest | forwards ref |
| `Input` | `label`, `error`, `hint`, `type`, rest | label + error wiring (`aria-describedby`) |
| `Select` | `label`, `options`, `error`, rest | native select styled |
| `Modal` | `open`, `onClose`, `title`, `children`, `footer`, `dismissible` | focus trap, Escape, scrim, bottom sheet on mobile |
| `Badge` | `tone` success/danger/warning/neutral, children | |
| `Skeleton`, `Spinner`, `EmptyState({icon,title,description,action})`, `ErrorBanner({message,onRetry})` | | |
| `ToastProvider` + `useToast()` | `toast.success(msg)`, `toast.error(msg)` | queue, auto-dismiss |

## 4. Event components
- **`EventCard`** props: `event`, `isAdmin`, `onBook(event)`, `onEdit(event)`, `onDelete(event)`, `onAddSeats(event)`.
  Shows date block, name, venue, time, category chip, price per ticket, seats text. Book button state: `has_started` -> disabled "Started"; else `is_sold_out` -> disabled "Sold out"; else enabled "Book" (shown for anonymous users too; clicking navigates to `/login`). Past events (only with include-past) get a muted style. Admin sees an icon-button row: Edit, Add seats, Delete (with accessible labels).
- **`EventGrid`** props: `events`, `loading`, `error`, `onRetry`, plus the card callbacks. Handles skeleton / empty / error / grid.
- **`EventFilters`** props: `value`, `onChange`, `onClear`. Fields: name, venue, category (All + 4), date from, date to, min price, max price, "Include past events" checkbox. Debounces text inputs (350 ms). Validates `min <= max` and `from <= to` inline before sending.
- **`BookDialog`** props: `event`, `open`, `onClose`, `onBooked(booking)`. Quantity stepper (buttons plus numeric input), min 1, max `min(event.seats_available, 10)`; shows unit price and live total (integer cents); confirm button "Book N tickets". Calls `bookings.book(eventId, tickets)` with a JSON integer (never a string).
- **`EventFormDialog`** props: `mode` create/edit, `event?`, `open`, `onClose`, `onSaved(event)`. Fields: code, name, venue, category, starts at (`datetime-local`), ticket price, and seats available (create only). Maps `ApiError.fields` onto inputs. Edit mode sends PUT with the six editable fields.
- **`AddSeatsDialog`** props: `event`, `open`, `onClose`, `onSaved(event)`. One integer input (min 1).
- **`ConfirmDeleteDialog`** props: `event`, `open`, `onClose`, `onDeleted(id)`. Destructive button; shows the 409 message inline if blocked.

## 5. Booking components
- **`BookingCard`** props: `booking`, `onCancel(booking)`. Shows event name (code), venue, event date/time, tickets, unit and total price, booked-at, status badge. Cancel button only if `booking.can_cancel`. Cancelled bookings dimmed.
- **`BookingList`** props: `bookings`, `loading`, `error`, `onRetry`, `onCancel`. Skeleton / empty / error / list.
- Cancel confirmation reuses `Modal` with a danger button "Cancel booking" and a secondary "Keep booking".

## 6. Hooks, context, API layer
- **Admin routes (Ticket 10–11):** `/admin` (`OverviewPage`), `/admin/events` (`EventsPage`, drawer/sheet via `?edit=<id>`), `/admin/events/new` (`NewEventPage` placeholder), `/admin/bookings` (`BookingsPage` placeholder), `/admin/check-in` (`CheckInPage` placeholder), `/admin/activity` (`ActivityPage` placeholder).
- `AuthContext`: `{ user, isAuthenticated, isAdmin, login(email,pw), register(data), logout() }`. Persists `{user, access, refresh}` in `localStorage` (try/catch every access). Exposes the token getter to `api/client.js`.
- `api/client.js`: `request(path, {method, body, params, auth=true})`; JSON in/out; adds `Authorization`; on non-2xx throws `ApiError(status, code, message, fields)` parsed from the envelope; non-JSON or network failure throws `ApiError` with code `network_error`. Has an `onUnauthorized` hook (used in Phase 13 for refresh).
- `api/events.js`: `list({includePast})`, `search(filters)`, `create`, `update`, `remove`, `addSeats`. `api/bookings.js`: `book`, `mine`, `cancel`. `api/auth.js`: `register`, `login`, `refresh`.
- `useEvents(filters)`: picks `list` when no filters are active, otherwise `search`, calling both with `auth: false` (never sends a token on public reads); returns `{events, loading, error, refetch}`; ignores stale responses (request id or AbortController).
- `useBookings()`: `{bookings, loading, error, refetch, replace(updated)}`.
- After book/cancel/admin mutations: patch from the response when it is a full object, else `refetch()`.

## 7. Testing expectations (Vitest + RTL)
Test behavior, not implementation: render with providers, mock `fetch` (or the `api` modules), assert on visible text and roles. Required suites: ApiClient, AuthContext + guards, Login/Register forms, EventCard states, EventFilters, BookDialog, BookingCard/List cancel visibility, EventFormDialog field-error mapping, interceptor refresh.

# ux.md: User Experience Spec

## 1. Roles and entry
- Anonymous: can open Events (`/`), search and filter without logging in, and open `/login` or `/register`. Clicking Book while anonymous redirects to `/login` with a `from` return path. Accessing `/bookings` redirects to `/login` and returns to `/bookings` after login. All admin controls require login as an admin.
- User: Events, My Bookings.
- Admin (`user.is_staff`): same as user plus management controls on the events page. The server enforces permissions regardless.

## 2. Core flows
1. **Register**: name, email, password -> on success, logged in and sent to Events. Field errors appear under inputs.
2. **Login**: email, password -> Events (or the page they came from). Wrong credentials show one banner: "Email or password is incorrect."
3. **Browse and search**: Events loads upcoming events publicly (anonymous or logged in). Typing in name/venue filters after 350 ms debounce. Category, date range and price range apply immediately. "Clear filters" resets. "Include past events" toggle shows started events (marked "Started").
4. **Book**: click Book -> if anonymous, navigate to `/login` (with return state so logging in brings the user back to Events); if authenticated, open dialog with quantity stepper (min 1, max = seats available, also capped at 10 per click for sanity in the stepper UI only; the API has no cap) and live total. Confirm -> loading -> success toast "Booked 2 tickets for Rock Night" and the card's seat count updates. Keep the dialog open on error.
5. **My Bookings**: list newest first. Cancelled bookings are dimmed with a Cancelled badge. Cancel button only when `can_cancel`. Click -> confirm dialog "Cancel this booking? 2 tickets will be released." -> success toast and the row updates.
6. **Admin: add event**: "New event" button in page header opens the event form dialog. On success the list refreshes and the toast confirms.
7. **Admin: edit/delete/add seats**: per-card menu or buttons. Edit uses the same dialog (seats field hidden; note "Use Add seats to change capacity"). Delete asks for confirmation. Add seats opens a one-field dialog.

## 3. Screen states (every data screen implements all)
| State | Behavior |
|---|---|
| Loading | skeleton cards (6 on events, 3 on bookings) |
| Empty | events: "No upcoming events match your filters." + Clear filters (or "No upcoming events yet." for admins with New event). bookings: "You have no bookings yet." + Browse events |
| Error | inline banner with message and Retry button; never a blank screen |
| Success | toast for mutations; data refetched or patched from the response |
| Offline/slow | free Render cold start can take about 30 s: after 4 s of loading show "Waking up the server, this can take up to a minute on first load." |

## 4. Button and field rules
- Book button disabled and labeled: sold out -> "Sold out"; started -> "Started"; otherwise "Book". Use `is_sold_out` and `has_started` from the API (server clock). Show the reason as visible text, not only a tooltip.
- Seats text: `n seats left` (warning style at 10 or fewer), `Sold out` at 0.
- Cancel button appears only when `can_cancel` is true.
- Submit buttons disable while a request is in flight and show a spinner. Prevent double submit.
- Client validation mirrors the API (see api.md) and runs on blur and submit; the server error mapping always wins and is displayed on the matching field via `fields`.
- Money shown with `Intl.NumberFormat` and `VITE_CURRENCY`. Totals use integer-cent math.
- Date/time shown in the user's local zone with a short zone name, e.g. "Sat 1 Mar 2027, 6:30 PM IST". `datetime-local` inputs convert to UTC ISO via `new Date(value).toISOString()` before sending, and API values convert back for editing.

## 5. Error code -> message (use `lib/errors.js`; fall back to the server `message`)
| code | UI message |
|---|---|
| `not_enough_seats` | "Not enough seats left. Only N available." (refetch the list) |
| `event_started` | "This event has already started." (refetch) |
| `already_cancelled` | "This booking is already cancelled." (refetch) |
| `event_has_bookings` | "This event has bookings and cannot be deleted." |
| `permission_denied` | "You don't have permission to do that." |
| `invalid_credentials` | "Email or password is incorrect." |
| `invalid_token` | silently try refresh once (Phase 13); otherwise log out and go to `/login` with "Your session expired. Please log in again." |
| `validation_error` | show each `fields` entry on its input; otherwise the message in a banner |
| network failure | "Can't reach the server. Check your connection and try again." |

## 6. Accessibility (required)
- Every control reachable and operable by keyboard; visible focus ring (brand, 2 px).
- Dialogs: `role="dialog"`, `aria-modal`, labelled by title, focus trapped, focus returns to the trigger on close, Escape closes.
- Inputs have associated `<label>`s; errors linked with `aria-describedby`; toasts use `role="status"` (errors `role="alert"`).
- Disabled buttons use the `disabled` attribute plus visible reason text.
- Color is never the only signal (badges also carry text).
- Touch targets at least 40 px. Respect `prefers-reduced-motion`.

## 7. Responsive behavior
- 360 px is the minimum supported width. No horizontal scroll at any width.
- Nav collapses to a compact bar with a menu button below 640 px.
- Dialogs become bottom sheets (full width, rounded top) on screens narrower than 640 px.
- Filters collapse into a "Filters" disclosure on mobile.

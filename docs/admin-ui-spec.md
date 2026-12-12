# Admin UI Specification (CR-03)

Source of truth for the admin panel (`frontend/src/admin/`, `frontend/src/ui/`), extracted directly from the 17 design artboards in `UI/admin/*.dc.html` (blank Page 2 `Artboard-wu4n.dc.html` excluded).

---

## 1. Color Tokens (`frontend/src/design/tokens.js`)

Usage counts come from `frontend/src/design/extracted.json`.

| Token | Value | Role | Count |
|---|---|---|---:|
| `surface` | `#FFFFFF` | Cards, sidebar, headers, modals, primary text | 207 |
| `canvas` | `#F6F7F9` | Page background | 26 |
| `canvas-alt` | `#F9FAFB` | Readonly fields, nested metric strips | 12 |
| `chip` | `#EEF0F4` | Segmented track, neutral badges, disabled fill | 47 |
| `neutral-soft` | `#F2F4F7` | Date tiles, informational callout fill | 4 |
| `ink` | `#101828` | Primary text, logo tile, dark camera frame | 78 |
| `ink-2` | `#344054` | Inactive nav text, secondary labels | 19 |
| `muted` | `#667085` | Muted text, table headers, subtitles | 132 |
| `subtle` | `#98A2B3` | Inactive nav icons, search/chevron icons | 11 |
| `badge-ink` | `#4A5068` | `.ps` badge text | 2 |
| `line` | `#E4E7EC` | Card, sidebar, header, tabbar borders | 39 |
| `line-soft` | `#EDEFF3` | Table cell dividers, metric grid dividers | 115 |
| `field` | `#D0D5DD` | Input/select/ghost button/avatar borders | 30 |
| `chart-grid` | `#D9DCEB` | Overview chart dashed gridlines | 2 |
| `brand` | `#2F5BEA` | Primary CTA, active tab/icon, progress fill | 60 |
| `brand-ink` | `#2447C7` | Text links, selected category chips | 8 |
| `brand-line` | `#C7D4FB` | Secondary bar segments | 11 |
| `brand-soft` | `#EEF3FF` | Brand badge/callout fill | 9 |
| `brand-tint` | `#E8EEFF` | Chart area fill, thumbnail tile tint | 7 |
| `brand-row` | `#F5F8FF` | Selected table row highlight (`Bookings`) | 1 |
| `brand-light` | `#7C9BFF` | Viewfinder scan laser line | 4 |
| `live` | `#22B573` | Live status dot, valid check circle | 17 |
| `success-soft` | `#DDF6E8` | `.ok` badge fill | 17 |
| `success-ink` | `#11633A` | `.ok` badge text | 23 |
| `success-tint` | `#EAF8F0` | Valid modal header, event thumbnail tint | 8 |
| `success-deep` | `#0B4A2B` | Valid modal headline text | 8 |
| `success-line` | `#BFE8D0` | Valid modal header divider | 3 |
| `warning-soft` | `#FFF1CC` | `.wa` badge fill | 23 |
| `warning-ink` | `#7A5200` | `.wa` badge text | 23 |
| `warning-deep` | `#6B4700` | Warning modal headline text | 3 |
| `warning-tint` | `#FFF6DB` | Warning modal header tint | 2 |
| `warning-line` | `#F1D58A` | Warning modal header divider | 2 |
| `warning` | `#D9A21B` | Warning bar fill | 3 |
| `danger-soft` | `#FFE1E0` | `.no` badge fill | 19 |
| `danger-ink` | `#8F1D1A` | `.no` badge text, delete heading | 12 |
| `danger` | `#D64545` | Sold-out bar fill, error input border | 7 |
| `danger-deep` | `#B3261E` | Destructive button text, field error text | 11 |
| `danger-line` | `#F3C2C0` | Delete danger box border | 2 |
| `danger-edge` | `#E3A3A0` | Delete ghost button border | 2 |
| `violet-soft` | `#F3E8FF` | Event activity icon tile | 6 |
| `violet-ink` | `#6B3FA0` | Event activity icon stroke | 6 |
| `rose-soft` | `#FDE8EF` | Theatre thumbnail tile tint (`Main`) | 1 |

---

## 2. Typography, Radii, Shadows, and Layout Dimensions

- **Font:** `Inter` (`@fontsource/inter` weights 400, 500, 600, 700), `font-variant-numeric: tabular-nums`.
- **Sizes (no default line-height):** `text-11`, `text-12`, `text-13`, `text-14`, `text-15`, `text-16`, `text-17`, `text-18`, `text-20`, `text-22`, `text-24`, `text-28`, `text-30`, `text-32`, `text-36`, `text-40`, `text-48`, `text-56`, `text-64`.
- **Weights:** `400` (default), `500`, `600`, `700`.
- **Letter spacing:** `-2px`, `-1.5px`, `-1.2px`, `-1px`, `-0.8px`, `-0.5px`, `-0.4px`, `-0.3px`, `0.6px`, `0.8px`, `1px`.
- **Radii:** `3px`, `4px`, `6px`, `8px`, `9px`, `10px`, `12px`, `16px`, `50%` (`full`), `16px 16px 0 0` (`sheet`).
- **Shadows:**
  - `brand`: `0 6px 16px rgba(47,91,234,.25)`
  - `nav`: `0 1px 2px rgba(16,24,40,.1)`
  - `seg`: `0 1px 4px rgba(20,24,60,.15)`
  - `modal`: `0 24px 60px rgba(16,24,40,.35)`
  - `drawer`: `-12px 0 40px rgba(15,18,38,.2)`
  - `row-active`: `inset 3px 0 0 #2F5BEA`
- **Shell dimensions & breakpoint:**
  - Breakpoint `md` (`768px`): `< 768px` renders mobile header (`56px`) + fixed bottom tab bar (`68px`) with `px-4 pt-5 pb-24` main padding; `>= 768px` renders sidebar (`260px`) + topbar (`64px`) with `p-8` (`32px`) main padding.
  - Controls: `44px` (`control`), drawer `480px`, modal `500px`.
  - Tailwind `preflight` is disabled; borders include explicit `border-solid` and each element preserves the design's `box-sizing` (`content-box` on `Topbar`, `MobileHeader`, `MobileTabBar`, `NavItem`, `Avatar`; `border-box` on `Sidebar`, `Card`, `Button`, `Input`, `Select`, `Textarea`).

---

## 3. Extracted Icons (`src/ui/icons.js` & `Icon.jsx`)

19 unique `24x24` line icons (`stroke="currentColor"`, `strokeWidth={1.8}`, `round` caps/joins):
`grid`, `calendar`, `receipt`, `scan`, `close`, `bell`, `plus`, `image`, `more`, `search`, `check`, `filter`, `swap`, `bolt`, `chevronRight`, `chevronLeft`, `info`, `xCircle`, `camera`.

Non-24px SVGs (`600x220` line chart, `300x90` sparkline, `120x120` gauge, `220x220` viewfinder, `90x90` QR [to be omitted per owner note]) belong to later feature tickets.

---

## 4. Shared UI Primitives (`src/ui/index.js`)

`Icon`, `Button` (`primary` / `ghost` / `plain`, `iconOnly`, `loading`, `disabled`, `fullWidth`, `as`), `Field`, `Input` (`leadingIcon`), `Select`, `Textarea`, `Card`, `PageTitle`, `SectionTitle`, `Muted`, `TextLink`, `Badge` (`ok` / `no` / `wa` / `ps` / `neutral` / `brand`), `ProgressBar`, `Segmented`, `FilterChips`, `Stepper`, `Toast`/`ToastProvider`/`useToast`, `Menu`, `StatCard`, `LineChart`, `BarChart`, `DonutGauge`, `ErrorBanner`, `EmptyState`, `InlineLoading`, `Table`/`Thead`/`Tr`/`Th`/`Td`, `NavItem`, `TabItem`, `Logo`, `Avatar`, `Overlay`, `Modal`, `Drawer`, `BottomSheet`.

---

## 5. Owner Deviations & Contradictions (CR-04 / Ticket 11+)

- **D1 (no green dots):** Removed `LiveDot` and all `●` / `#22B573` dot indicators from `Sidebar` ("Event operations"), `Topbar` ("Sample data"), and future check-in headers; enforced via `parity/patches.js` (`noGreenDots`) and `guardrails.test.js`.
- **D2 (Events desktop target):** `Form.dc.html` table is outdated; desktop `/admin/events` reuses the richer Overview `EventsPanel` table + `Form.dc.html` drawer/toast chrome + `MFormEdit.dc.html` edit form fields.
- **D3 (Delete event rule):** Backend/assessment forbids cancelling confirmed bookings on event delete (`409 event_has_bookings`), so `DeleteEventSection` blocks deletion with `"{n} bookings exist, so this event can't be deleted."` when `bookingsTotal > 0`.
- **D4 (Derived states & planner defaults):** `PAST_AFTER_HOURS = 24`, `QUICK_ADD_SEATS = 50`, `"Today"` label rule (`same UTC day && already started`, matching Cup Final "Today" vs Rock Night "12 Dec"), `Menu` items (`View bookings`, `Copy event code`), sort labels, text Date/Time inputs, and `/admin/activity` placeholder copy.
- **D5 (Production-grade buttons):** Removed heavy glowing `shadow-brand` from primary buttons in favor of crisp `shadow-nav` + `hover:bg-brand-ink` / `hover:bg-canvas-alt`.
- **D6 (Interactive BarChart):** Desktop `Bookings this week` uses interactive `BarChart` with `Online` / `Mobile` channel toggle in EventHub brand palette (`#2F5BEA` / `#7C9BFF`).
- **Design contradictions:** Overview KPI `"Upcoming events: 12"` vs Events status chip `"Upcoming: 7"` (both preserved in `designSample.js`); `Rock Night` shows `"Upcoming"` in table while `"Happening now"` shows `842 / 1,200 checked in`.

---

## 6. Screen Map & Parity Registry (`frontend/parity/screens.js`)

| Parity ID | Artboard | Size | Route | Status |
|---|---|---:|---|---|
| `shell-desktop` | `Main.dc.html` | 1440x2300 | `/admin?parity=1` | `active` (`noGreenDots`) |
| `shell-mobile` | `MMain.dc.html` | 390x2250 | `/admin?parity=1` | `active` (`noGreenDots`) |
| `overview-desktop` | `Main.dc.html` | 1440x2300 | `/admin?parity=1&now=2026-12-12T17:00:00Z` | `active` (D5/D6 apply) |
| `overview-mobile` | `MMain.dc.html` | 390x2250 | `/admin?parity=1&now=2026-12-12T17:00:00Z` | `active` (D5 applies) |
| `events-desktop` | `Form.dc.html` | 1440x960 | `/admin/events` | `reference-outdated` (D2) |
| `events-desktop-drawer-chrome` | `Form.dc.html` | 1440x960 | `/admin/events?parity=1&now=2026-12-12T17:00:00Z&edit=rock-night` | `active` |
| `events-mobile-list` | `MForm.dc.html` | 390x1400 | `/admin/events?parity=1&now=2026-12-12T17:00:00Z` | `active` |
| `events-mobile-edit` | `MFormEdit.dc.html` | 390x1320 | `/admin/events?parity=1&now=2026-12-12T17:00:00Z&edit=rock-night` | `active` |
| `new-event-desktop` | `NewEvent.dc.html` | 1440x2500 | `/admin/events` | `pending` |
| `new-event-mobile` | `MNewEvent.dc.html` | 390x2650 | `/admin/events` | `pending` |
| `bookings-desktop` | `Bookings.dc.html` | 1440x1250 | `/admin/bookings` | `pending` |
| `bookings-mobile` | `MBookings.dc.html` | 390x1280 | `/admin/bookings` | `pending` |
| `checkin-desktop` | `Checkin.dc.html` | 1440x1400 | `/admin/check-in` | `pending` |
| `checkin-code-desktop` | `CheckinCode.dc.html` | 1440x1300 | `/admin/check-in` | `pending` |
| `checkin-valid-desktop` | `CheckinValid.dc.html` | 1440x1400 | `/admin/check-in` | `pending` |
| `checkin-rejected-desktop` | `CheckinRejected.dc.html` | 1440x1400 | `/admin/check-in` | `pending` |
| `checkin-mobile` | `MCheckin.dc.html` | 390x844 | `/admin/check-in` | `pending` |
| `checkin-code-mobile` | `MCheckinCode.dc.html` | 390x844 | `/admin/check-in` | `pending` |
| `checkin-valid-mobile` | `MCheckinValid.dc.html` | 390x844 | `/admin/check-in` | `pending` |
| `checkin-rejected-mobile` | `MCheckinRejected.dc.html` | 390x844 | `/admin/check-in` | `pending` |

### Owner Canvas Notes for Later Tickets
1. **Bookings screen:** must **NOT** show the 128px "Ticket QR code" SVG (`Bookings.dc.html`).
2. **Desktop Edit drawer (`Form.dc.html`):** outdated; target design is the newer mobile edit sheet (`MFormEdit.dc.html`) combined with the New Event fields (`NewEvent.dc.html`, `MNewEvent.dc.html`).

---

## 6. Parity Workflow

Run from `frontend/`:
```bash
npm run parity -- --only shell-desktop,shell-mobile
```
- Serves `UI/admin/` on `127.0.0.1:5174` and Vite on `127.0.0.1:5173`, intercepting Google Fonts with local `@fontsource/inter` `.woff2` files.
- Compares screenshots with `pixelmatch` (`threshold: 0.1`, `includeAA: false`) and writes `-reference.png`, `-actual.png`, `-diff.png` into `frontend/parity/output/` (gitignored). Any non-zero diff fails the parity suite.

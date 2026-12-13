# design.md: Visual Design System

> **Note (CR-03 / CR-05):** For the admin area (`/admin/*`), [docs/admin-ui-spec.md](admin-ui-spec.md) is the source of truth; for the public user app (`/`, `/events/:id`, `/checkout/:id`, `/bookings`), [docs/user-ui-spec.md](user-ui-spec.md) is the source of truth. The teal (`#0F5C54`) and burnt-orange (`#C4561B`) tokens below do **not** apply.

Goal: a calm, production-grade ticketing product. Light theme only. It must not look like a generic generated template.

## 1. Direction
- Think editorial ticket stub: clean white cards on a warm off-white page, strong typographic hierarchy, one confident accent color, generous whitespace.
- Information first: date, venue and price are scannable at a glance. Decoration serves the content.
- Avoid: purple/blue gradient backgrounds, glassmorphism, neon glows, emoji as icons, stock hero banners, rainbow category colors, heavy drop shadows, centered everything, lorem-ipsum-looking copy.

## 2. Tokens (put in `tailwind.config.js` under `theme.extend`)
### Color
| Token | Hex | Use |
|---|---|---|
| `canvas` | `#F6F5F2` | page background |
| `surface` | `#FFFFFF` | cards, dialogs, inputs |
| `ink` | `#16181D` | primary text |
| `ink-muted` | `#5B606B` | secondary text |
| `ink-faint` | `#8A8F9A` | placeholders, meta |
| `line` | `#E4E2DC` | borders, dividers |
| `line-strong` | `#CFCCC3` | input borders, hover borders |
| `brand` | `#0F5C54` | primary buttons, links, focus accent (deep teal) |
| `brand-hover` | `#0B4A44` | primary hover |
| `brand-soft` | `#E3F0EE` | selected states, subtle fills |
| `accent` | `#C4561B` | price emphasis, small highlights (burnt orange, use sparingly) |
| `success` / `success-soft` | `#1F7A4D` / `#E4F3EA` | confirmed |
| `warning` / `warning-soft` | `#9A6A00` / `#FBF1D6` | low seats |
| `danger` / `danger-soft` | `#B3261E` / `#FBE7E5` | errors, destructive, cancelled |
| `neutral-soft` | `#EEEDE8` | sold out, started, disabled fills |

Contrast: all text/background pairs must meet WCAG AA (4.5:1 body, 3:1 large). `ink-faint` is for non-essential meta only.
Category chips use one neutral style with a small leading icon per category (lucide: `Music`, `Presentation`, `Trophy`, `Drama`). Do not use a different hue per category.

### Typography
- Family: Inter (self-hosted via `@fontsource/inter`, weights 400, 500, 600, 700), fallback `system-ui, sans-serif`.
- Numbers: `font-variant-numeric: tabular-nums` for prices, seat counts and dates.
- Scale: page title 28/36 semibold; section title 20/28 semibold; card title 18/24 semibold; body 15/24; small 13/20; micro (labels) 12/16 medium uppercase tracking-wide, used sparingly.

### Spacing, radius, elevation
- 4 px base grid. Page max width 1200 px, side padding 16 (mobile) / 24 (tablet) / 32 (desktop).
- Radius: inputs and buttons 8, cards 12, dialogs 16, chips full.
- Elevation: cards use a 1 px `line` border and no shadow; hover raises border to `line-strong` plus `shadow-sm`. Dialogs use `shadow-xl` over a `ink/40` scrim.

### Motion
- 150 ms ease-out for hover/focus; 200 ms for dialog fade+8px rise. Respect `prefers-reduced-motion` (disable transforms).
- Loading uses skeleton cards matching the final card size. No spinners over content except inside buttons.

## 3. Component styling rules
- **Button**: primary (brand bg, white text), secondary (surface, line-strong border, ink text), danger (danger bg), ghost. Height 40 (default) / 36 (small). Disabled: `neutral-soft` bg, `ink-faint` text, `cursor-not-allowed`, never just lower opacity. Loading state shows an inline spinner and keeps width.
- **Input/Select**: 40 px height, surface bg, `line-strong` border, brand focus ring (2 px, offset 2). Error state: danger border + message below in `danger` 13 px with an icon. Labels above inputs, always visible.
- **Badge**: pill, 12 px medium. Confirmed = success-soft/success. Cancelled = danger-soft/danger. Sold out / Started = neutral-soft/ink-muted. Low seats (<= 10) = warning-soft/warning.
- **Event card**: surface, 12 radius, 1 px line. Left: date block (month abbreviation small, day large). Body: title, venue with `MapPin`, time with `Clock`, category chip. Footer: price in `accent` semibold with "per ticket" muted, seats status, Book button right-aligned.
- **Dialog**: 16 radius, max width 480, focus trapped, Escape closes, scrim click closes unless a request is in flight.
- **Toast**: bottom-right (top on mobile), surface with left color bar, auto-dismiss 4 s, errors stay 6 s.
- **Empty state**: simple line icon (lucide), one-line title, one-line help, one action.
- **Icons**: lucide-react only, 16 or 20 px, stroke 1.75.

## 4. Layout
- App shell: sticky top bar (surface, bottom border) with product name left, nav (Events, My Bookings) center-left, user menu right (name, role badge for admin, Log out).
- Events grid: 1 column < 640 px, 2 columns 640 to 1023 px, 3 columns >= 1024 px, gap 16 to 24.
- Filters: a single row card above the grid on desktop; collapsible "Filters" panel on mobile.
- Auth pages: centered 400 px card on canvas with product name above; no hero image.

## 5. Copy tone
Short, plain, specific. Buttons are verbs ("Book tickets", "Cancel booking", "Add seats"). Errors say what happened and what to do. No exclamation marks, no emoji.

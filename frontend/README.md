# EventHub Frontend SPA

Single-page React application for the **Event Ticket Booking System**, built with **React 18**, **Vite 6**, **Tailwind CSS 3**, and **React Router 6**. Serves both the public event discovery and booking experience and the staff-only admin operations console from a single shared UI primitive library.

---

## Table of Contents

1. [Why React, Vite, and Tailwind](#why-react-vite-and-tailwind)
2. [Test-Driven and Guardrail-Enforced Development](#test-driven-and-guardrail-enforced-development)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Checkout and Auth Flows](#checkout-and-auth-flows)
6. [Application Routes](#application-routes)
7. [Project Structure](#project-structure)
8. [Environment Variables](#environment-variables)
9. [Local Setup and Testing](#local-setup-and-testing)
10. [Deployment](#deployment)

---

## Why React, Vite, and Tailwind

| Concern | How This Stack Solves It |
| --- | --- |
| **Shared design system** | All user and admin surfaces compose from one set of primitives in `src/ui/` and centralized design tokens in `src/design/tokens.js` using `@fontsource/inter`. |
| **Fast build and local proxying** | Vite 6 provides sub-second HMR and proxies `/api` requests to either a local Django server or the deployed Render API without CORS friction during development. |
| **Role-isolated routing** | `RequireAuth` and `RequireAdmin` route guards separate public browsing (`/` and `/events/:id`), authenticated user flows (`/checkout/:id`, `/bookings`, `/wishlist`, `/profile`), and staff-only `/admin/*` operations. |
| **In-browser QR and camera scanning** | `qrcode` generates scannable `EVT-XXXXXX` entry passes on user tickets, while `jsqr` powers continuous multi-ticket QR verification in the admin Gate Check-In scanner without leaving the browser. |
| **Zero-secret client integrations** | Google Sign-In (GIS) and Razorpay Checkout load their official browser scripts on demand and send signed tokens/signatures to the Django backend for cryptographic verification. |

---

## Test-Driven and Guardrail-Enforced Development

Frontend components, hooks, and pages are verified with **Vitest + React Testing Library**, **ESLint**, and automated structural tests:

1. **Red:** Write component/page tests with stubbed API responses (`src/test/fetchStub.js`) for loading, empty, error, and happy-path states.
2. **Green:** Implement the view, API client, and state hooks to satisfy the behavior.
3. **Refactor:** Keep functions concise (ESLint enforces `max-lines-per-function <= 40`), extract shared helpers, and run `vitest`, `eslint`, and `vite build`.

### Automated Quality Checks

| Check | Location | What It Enforces |
| --- | --- | --- |
| **Page & Component Tests** | `src/user/pages/*.test.jsx`, `src/admin/pages/*.test.jsx`, `src/ui/*.test.jsx` | Public browsing, auth redirects, Razorpay & free checkout flows, cancellations, and admin CRUD/check-in. |
| **Auth & HTTP Layer Tests** | `src/auth/*.test.jsx`, `src/api/*.test.js` | Token refresh deduplication, `auth: 'none' \| 'required'` header rules, and unified `ApiError` parsing. |
| **Backend Category Parity** | `src/user/model/categories.test.js` | Parses `backend/apps/events/constants.py` directly so frontend category tabs and labels stay locked to the backend enum. |
| **ESLint Rules** | `eslint.config.js` | `max-lines-per-function` (`<= 40`), React Hooks rules, and JSX accessibility (`eslint-plugin-jsx-a11y`). |

---

## Tech Stack

| Layer | Technology | Version |
| --- | --- | --- |
| **UI Library** | React / React DOM | `18.3.1` |
| **Routing** | React Router DOM | `6.30.6` |
| **Build Tool** | Vite | `6.4.6` |
| **Styling** | Tailwind CSS + PostCSS + Autoprefixer | `3.4.19` |
| **Typography** | `@fontsource/inter` | `5.3.1` |
| **Date Picker** | `react-day-picker` | `10.0.2` |
| **QR Generation & Scanning** | `qrcode` / `jsqr` | `1.5.4` / `1.4.0` |
| **Unit & Integration Tests** | Vitest + Testing Library + `jsdom` | `5.1.2` / `16.3.3` |
| **E2E & Visual Parity** | Playwright + `pixelmatch` | `1.66.0` / `8.0.0` |
| **Linting & Formatting** | ESLint + Prettier | `9.39.5` / `3.10.2` |

---

## Architecture

```mermaid
flowchart LR
    Routes["AppRoutes (routes.jsx)"] --> Guards["RequireAuth / RequireAdmin"]
    Guards --> UserPages["User App (src/user/)"]
    Guards --> AdminPages["Admin Console (src/admin/)"]
    UserPages --> UI["Shared UI Primitives (src/ui/)"]
    AdminPages --> UI
    UserPages --> UserApi["userApi + razorpay.js"]
    AdminPages --> AdminApi["liveAdminApi.js"]
    UserApi --> Http["http.js (JWT + Refresh Lock)"]
    AdminApi --> Http
    Http --> Backend["Django REST API (/api/*)"]
```

### Module Boundaries

| Directory | Responsibility |
| --- | --- |
| `src/ui/` | Reusable, accessible UI primitives (`Button`, `Card`, `Modal`, `Table`, `Calendar`, `TicketQR`, `Skeleton`, `Toast`, `Icon`). |
| `src/design/` | Color, spacing, typography tokens (`tokens.js`) and base CSS (`base.css`). |
| `src/auth/` | `AuthProvider`, `sessionStorage.js`, `GoogleSignInButton`, `useGoogleIdentity`, and route guards. |
| `src/api/` | `http.js` (single fetch wrapper with automatic 401 token refresh), `ApiError.js`, `liveAdminApi.js`, and `status.js`. |
| `src/user/` | Public event discovery, category-aware checkout, Razorpay integration, wishlist, profile, and user notifications. |
| `src/admin/` | Overview analytics, event management (media + lineup), booking inspector, continuous QR gate check-in, activity feed, and settings. |
| `src/lib/` | Shared hooks and utilities (`useAsync`, `useMenu`, `useDebounce`, `listStorage`, `format`, `clock`). |

---

## Checkout and Auth Flows

### Token Refresh & Public Browsing

Public endpoints (`/api/events`, `/api/events/search`, `/api/events/:id`) call `http(..., { auth: 'none' })` so a stale token never triggers a `401 invalid_token` during anonymous browsing. Protected calls use `auth: 'required'` and share a single in-flight refresh promise (`refreshInFlight`) when an access token expires.

### Paid vs. Free Checkout

```mermaid
sequenceDiagram
    participant U as User
    participant C as CheckoutPage
    participant API as Backend API
    participant RZP as Razorpay Modal

    U->>C: Click Review -> Pay & confirm
    alt Free Event (price == 0)
        C->>API: POST /api/events/{id}/book
        API-->>C: 201 Booking (EVT-XXXXXX)
    else Paid Event (price > 0)
        C->>API: POST /api/events/{id}/payment/order
        API-->>C: { keyId, orderId, amount, currency }
        C->>RZP: Open Razorpay Checkout
        RZP-->>C: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
        C->>API: POST /api/events/{id}/payment/verify
        API-->>C: 201 Booking (EVT-XXXXXX)
    end
    C->>U: Navigate to /bookings/{id} (QR Ticket Pass)
```

---

## Application Routes

| Path | Access | Page | Purpose |
| --- | --- | --- | --- |
| `/` | Public | `HomePage` | Featured showcase, category tabs, city/date/price search |
| `/events/:id` | Public | `EventPage` | Event gallery, venue layout, lineup performers, ticket selector |
| `/login`, `/register` | Public | `AuthPage` | Email/password auth and Continue with Google |
| `/checkout/:id` | User | `CheckoutPage` | Category-specific ticket/seat selector, review, and Razorpay checkout |
| `/bookings` | User | `BookingsPage` | Upcoming, past, and cancelled bookings with QR passes and cancellation |
| `/bookings/:id` | User | `BookingConfirmedPage` | Printable QR entry pass and booking summary |
| `/wishlist` | User | `WishlistPage` | Saved events persisted locally |
| `/profile` | User | `ProfilePage` | Account details and quick navigation |
| `/admin` | Staff | `OverviewPage` | KPI cards, 21-day booking trend chart, gate progress |
| `/admin/events` | Staff | `EventsPage` | Event table, edit drawer, add seats, featured toggle, media/lineup |
| `/admin/events/new` | Staff | `NewEventPage` | Create new event with date picker, images, and lineup |
| `/admin/bookings` | Staff | `BookingsPage` | All bookings with guest info, Razorpay IDs, and CSV export |
| `/admin/check-in` | Staff | `CheckInPage` | Continuous `jsQR` camera scanner, manual code lookup, live gate stats |
| `/admin/activity` | Staff | `ActivityPage` | Real-time booking, cancellation, and event feed |
| `/admin/settings` | Staff | `AdminSettingsPage` | Gate defaults, notification filters, and Razorpay gateway status |

---

## Project Structure

```text
frontend/
├── index.html
├── vite.config.js           # Dev server on :5173 with /api proxy and Vitest config
├── tailwind.config.js       # Maps CSS tokens from src/design/
├── eslint.config.js
├── .env.example
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── routes.jsx
│   ├── api/                 # http.js, ApiError.js, liveAdminApi.js, status.js
│   ├── auth/                # AuthProvider, GoogleSignInButton, route guards
│   ├── design/              # tokens.js, base.css, guardrails.test.js
│   ├── lib/                 # Shared hooks, formatters, storage helpers
│   ├── ui/                  # Shared primitive components + unit tests
│   ├── user/                # Public discovery, checkout, bookings, wishlist, profile
│   └── admin/               # Admin shell, events, bookings, gate check-in, settings
└── package.json
```

---

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env` when overriding defaults locally.

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_MODE` | `live` | API adapter mode (`live` for Django backend) |
| `VITE_API_BASE_URL` | `""` (dev) / Render URL (prod) | Backend origin without trailing slash |
| `VITE_CURRENCY` | `INR` | Display currency code |
| `VITE_GOOGLE_CLIENT_ID` | `""` | Google OAuth Web Client ID (hides Google button when unset) |
| `VITE_API_PROXY_TARGET` | Render URL | Vite dev server `/api` proxy target |

---

## Local Setup and Testing

### 1. Install and Run Dev Server

```powershell
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`. By default `vite.config.js` proxies `/api` to the deployed Render backend, or you can point `VITE_API_PROXY_TARGET=http://localhost:8000` at a local Django server.

### 2. Tests, Linting, and Production Build

```powershell
# Run Vitest unit & integration suite
npm test

# Lint and formatting checks
npm run lint

# Build production bundle into dist/
npm run build
```

---

## Deployment

The frontend deploys to **Vercel** as a Vite static SPA:

- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**: `VITE_API_BASE_URL` (backend URL without trailing slash), `VITE_GOOGLE_CLIENT_ID`, `VITE_API_MODE=live`, `VITE_CURRENCY=INR`.

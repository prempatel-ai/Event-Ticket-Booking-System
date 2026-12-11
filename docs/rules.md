# rules.md: Hard Rules (non-negotiable)

## 1. Source of truth and scope
1. `docs/assessment.md` overrides everything. Conflicts go to `docs/memory.md` "Blockers".
2. Build only what the docs describe. No new features, libraries, services or infrastructure (no Redis, Celery, payments, seat maps, pagination, rate limiting, i18n, dark mode).
3. Locked decisions in `docs/memory.md` section 2 cannot change without owner approval.
4. Unspecified detail: choose the simplest option that fits `docs/principles.md` and log it in memory.md.

## 2. TDD
1. No production code without a failing test that demands it. See `docs/agent.md` loop.
2. See each new test fail before writing code. A test that never failed proves nothing.
3. Commit order per behavior: `test` (Red) -> `feat`/`fix` (Green) -> `refactor`. Do not combine them.
4. Never delete or weaken a test to get green. Fix the code.
5. Business logic tests hit real PostgreSQL. No SQLite, no in-memory DB, no mocking the ORM for service tests. Mock only external boundaries (none expected) or to force a failure path (rollback tests).
6. Time-dependent logic uses the injected clock. Never `datetime.now()` or `timezone.now()` inside services, selectors or serializers. Only `SystemClock` calls the real clock.
7. Tests are deterministic: no sleeps for synchronization (use barriers/events), fixed random seeds, no reliance on test order.
8. Coverage gates: backend overall >= 90%, `services/` and `common/` 100%. Frontend: every component in `docs/ui.md` section 7 has tests.

## 3. Git
1. Small, frequent commits. One purpose each. Conventional prefixes (`test`, `feat`, `fix`, `refactor`, `docs`, `chore`, `build`).
2. Messages describe the behavior and the Red/Green/Refactor stage. Body explains why when not obvious.
3. Every commit gets `Co-authored-by: Google Antigravity <antigravity@google.com>` after two blank lines. Add other AI tool trailers when they contributed (for Claude: `Co-authored-by: Claude <noreply@anthropic.com>`).
4. Never rewrite pushed history. Never squash. Never commit secrets, `.env`, `node_modules`, `.venv`, build output, coverage HTML.
5. Commit `docs/` updates (memory.md) as `docs(memory): ...`.

## 4. Backend code
1. Layering per `docs/architecture.md`: views thin, serializers validate shape, services own rules and transactions, selectors read, models hold constraints. No business logic in views, serializers or models' `save` beyond normalization.
2. Seat changes only via single guarded `UPDATE` statements with `F()` expressions. Never read seats, compute in Python, then save.
3. Booking and cancel run inside `transaction.atomic()`. Do not catch and swallow exceptions inside the atomic block.
4. All invariants are also enforced by DB constraints (CHECK, UNIQUE, FK PROTECT). App-level checks give friendly errors; the DB is the last line of defense.
5. Domain errors are exceptions from `apps/common/exceptions.py` with stable `code`. No ad-hoc `Response({"error": ...})` in views. Never return 500 for bad input.
6. Strict integer parsing: `type(value) is int`. Never `int(value)` on user input.
7. Money is `Decimal`. Never float. Quantize to 2 places.
8. Type hints on public functions. Docstrings on every module, class and public function (what and why, not a line-by-line echo). Comments explain non-obvious decisions, especially concurrency and ordering of checks.
9. Names: intention-revealing, no abbreviations except common ones (`id`, `qs`). Functions do one thing and stay under about 30 lines. No dead code, no commented-out code, no TODOs left behind.
10. Lint/format: `ruff` (lint + format) and `isort` rules via ruff; run before each commit. Add `ruff` to dev requirements.

## 5. Frontend code
1. Follow `docs/ui.md`, `docs/ux.md`, `docs/design.md` exactly. Light theme only. Use tokens from `tailwind.config.js`, no arbitrary hex values in components.
2. Components do not call `fetch`. Only `src/api/*` does. Pages compose; components are reusable and prop-driven.
3. Server decides time-based state (`has_started`, `is_sold_out`, `can_cancel`). Do not compute these from the browser clock.
4. Send tickets/seats as JSON integers. Compute money with integer cents.
5. Every request has loading, error and empty handling. No unhandled promise rejections. No `console.log` left behind.
6. Accessibility rules in `docs/ux.md` section 6 are requirements, not polish.
7. Lint with ESLint + Prettier; run before each commit.
8. No UI libraries beyond those in `docs/project_documentation.md`. No emoji in UI.

## 6. Security
1. No secrets in git. `.env.example` has placeholders only. Production secrets are Render/Vercel env vars.
2. Never trust the client: server enforces all permissions and validation. `is_staff` can never be set via API payloads.
3. Login errors do not reveal whether the email exists.
4. `DEBUG=False` in production; error responses never include stack traces.
5. CORS restricted to configured origins. No wildcard in production.
6. Passwords only through Django's hashers and validators.

## 7. Documentation
1. README is a deliverable; keep its sections current as features land.
2. Keep `docs/memory.md` accurate after every task.
3. Do not touch `prompts/` (owner's AI history). Do not edit `docs/assessment.md`.
4. Public docs must not contain the owner's private information beyond what README needs (demo admin credentials are demo-only values).

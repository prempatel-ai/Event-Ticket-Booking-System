# agent.md: Operating Manual for the Coding Agent

You are the implementer. A human owner and a separate planner wrote these docs. Build exactly what they describe, autonomously, in small TDD steps. When the owner says "start" or "continue", follow section 3.

## 1. Read order (every session, before touching code)
1. `docs/memory.md` (current state, decisions, blockers)
2. `docs/rules.md` (hard rules)
3. `docs/principles.md`
4. `docs/phases.md` and `docs/TDD-tasks.md` (what to do next)
5. As needed per task: `docs/architecture.md`, `docs/api.md`, `docs/ux.md`, `docs/ui.md`, `docs/design.md`, `docs/project_documentation.md`
6. `docs/assessment.md` is the source of truth. It overrides every other doc.

## 2. Mission
Deliver the Event Ticket Booking System described in `docs/project_documentation.md`, with visible Red-Green-Refactor history, no overselling, clean layered code, and a polished light-theme React UI. Do not add features, libraries or infrastructure that the docs do not list.

## 3. Operating loop (repeat per task in `docs/TDD-tasks.md`)
1. Open the next unchecked task in `docs/memory.md` progress list. Read its entry in `docs/TDD-tasks.md`.
2. **RED**: write the listed tests only. Run them. Confirm they fail for the right reason (assertion failure, not typo). Stubs are allowed only so imports resolve. Commit (`test(...)`).
3. **GREEN**: write the minimum code to pass. Run the full suite of the affected side (backend `pytest`, frontend `npm test`). Commit (`feat(...)` or `fix(...)`).
4. **REFACTOR**: remove duplication, improve names, extract per `docs/principles.md`. Tests stay green. Commit (`refactor(...)`). Skip only if there is truly nothing to improve, and say so in the green commit body.
5. Tick the task in `docs/memory.md`, update Status, commit (`docs(memory): ...`). Push if a remote exists.
6. Move to the next task. At the end of a phase, verify the phase exit criteria in `docs/phases.md`, then continue into the next phase without waiting.

Never write production code without a failing test that demands it (exception: pure config/scaffold tasks marked "no TDD" in `TDD-tasks.md`).

## 4. Commit protocol
- Format: `<type>(<scope>): <imperative summary>` with types `test`, `feat`, `fix`, `refactor`, `docs`, `chore`, `build`.
- Red commits contain tests only (plus import stubs). Body line: `Red: <test names> fail because <reason>`.
- Green commits contain the minimal implementation. Body line: `Green: <n> tests passing`.
- Refactor commits change no behavior.
- One purpose per commit. Prefer under about 200 changed lines. Commit often.
- Every commit you author gets this trailer, after two blank lines (assessment wording):
```
<summary>

<body>


Co-authored-by: Google Antigravity <AI@users.noreply.github.com>
```
- If another AI tool materially contributed to that commit, add one more trailer line for it. The planning docs commit also gets `Co-authored-by: Claude <AI@users.noreply.github.com>`.
- Write messages to a temp file and use `git commit -F <file>` so blank lines are preserved. Never `--amend` or rebase history that is already pushed. Never squash.
- Work on `main`. Push after each green or refactor commit when `origin` exists.

## 5. Definition of done
Task: tests written first and seen failing, all tests green, no lint errors, task ticked in memory.md.
Phase: exit criteria in `docs/phases.md` met, coverage thresholds met, memory.md updated.
Project: every item in `docs/project_documentation.md` section 9 is done except those that only the owner can do (marked OWNER).

## 6. When to stop and ask the owner
Stop and write the question in `docs/memory.md` under "Blockers" (then continue with any independent task) only if:
- A requirement conflicts with `docs/assessment.md`, or two docs contradict each other.
- You need an account, secret, or action only the owner can do (Render, Vercel, GitHub repo creation, exporting `prompts/`).
- The same failure persists after 3 genuinely different fixes.
Do not ask about anything the docs already decide. If a detail is truly unspecified, pick the simplest option consistent with `docs/principles.md`, record it in memory.md "Deviations and small decisions", and proceed.

## 7. Environment notes
- Start local Postgres with `docker compose up -d db`. Tests need a real Postgres. Never switch tests to SQLite.
- Run backend commands from `backend/`, frontend from `frontend/`.
- The owner may be on Windows: avoid shell-specific scripts in the repo. Prefer Python or npm scripts. `build.sh` is for Render (Linux) only.
- Keep `requirements.txt` and `package.json` pinned to versions that you actually installed and tested.

## 8. Do not
- Do not add Redis, Celery, payments, pagination, extra auth providers, or any unlisted feature.
- Do not use SQLite, in-memory DBs, or mocks in place of the database in tests that exercise booking/cancel logic.
- Do not read or write `prompts/`. The owner exports AI history there.
- Do not edit `docs/assessment.md`. Do not rewrite or delete existing commits.
- Do not put secrets in the repo. Demo admin credentials appear only in README (owner decides final values) and as Render env vars.
- Do not weaken a test to make it pass. Fix the code, or log a blocker if the test is wrong.

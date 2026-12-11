# principles.md: Application and Engineering Principles

Use these to resolve any decision the other docs leave open.

## 1. Product principles
1. **Correctness over features.** A smaller system that never oversells beats a bigger one that sometimes does.
2. **The server is the authority.** Seats, time, permissions and prices come from the server. The UI reflects them, never decides them.
3. **Fail loudly and clearly.** Every rejected request returns a stable code and a human message. A failed request changes nothing.
4. **History is data.** Bookings are never deleted. Cancelling is a state change. Prices are snapshotted so past bookings never change.
5. **Simple for the user.** One obvious action per screen, clear states (sold out, started, cancelled), no dead ends.

## 2. Engineering principles
1. **Make invalid states unrepresentable.** DB constraints (CHECK, UNIQUE, FK PROTECT) back every business rule. App checks produce friendly errors on top.
2. **Atomic by construction.** Anything that touches seats is one guarded SQL statement or a transaction. No read-modify-write across requests.
3. **Time is a dependency.** All time logic goes through the injectable clock so rules are testable at exact boundaries (`start == now`).
4. **Parse, don't trust.** Validate type, range and shape at the edge. Strict types for counts (a boolean is not a number).
5. **One rule, one place.** Started check, normalization, error mapping, money math each live in one module.
6. **Thin edges, rich core.** HTTP and React are adapters. Rules live in services and are testable without HTTP or a browser.
7. **Prefer boring.** Standard Django/DRF/React patterns, small functions, explicit names. Cleverness needs a comment and a test.
8. **Tests tell the story.** Test names read like requirements. The commit history shows Red, Green, Refactor.
9. **Small steps.** Small commits, small functions, small PRs worth of change.
10. **YAGNI with a README note.** If something would be nice but is not asked, list it as a limitation instead of building it.

## 3. SOLID in this codebase
| Principle | How it shows up |
|---|---|
| Single Responsibility | Views handle HTTP, serializers handle shape, services handle rules, selectors handle reads, models handle data and constraints. `BookingService` books; `CancellationService` cancels |
| Open/Closed | New categories, error codes or filters are added by extending constants, the exception map or the filter-rule list, not by editing control flow |
| Liskov | Domain exceptions share one base (`DomainError`) and are interchangeable in the handler. `Clock` implementations (System, Fixed) are substitutable |
| Interface Segregation | Services depend on a tiny `Clock` protocol (`now()`), not on Django internals. Selectors expose only the queries needed |
| Dependency Inversion | Services receive the clock through the constructor; views obtain services via factories. Services never import views, serializers or DRF |

Frontend equivalents: components get data and callbacks via props; `api/*` is the only network boundary; hooks encapsulate data fetching; presentational components know nothing about HTTP.

## 4. Error handling principles
- Expected failures are domain exceptions with stable codes. Unexpected failures become a generic 500 with no internals leaked.
- Check order is part of the contract (see api.md) and is tested.
- Errors in the UI say what happened and what the user can do next.

## 5. Naming and structure
- Verbs for functions (`book`, `cancel`, `add_seats`), nouns for classes, `is_/has_/can_` for booleans.
- Files named for what they hold; no `utils.py` dumping ground. Shared helpers have a home (`common/`, `lib/`).
- Test files mirror source files.

## 6. Definition of "clean" for review
A reviewer should be able to: find where any rule lives in under a minute; read a service method top to bottom without scrolling; understand a test without reading the implementation; see a Red commit followed by a Green commit for each behavior.

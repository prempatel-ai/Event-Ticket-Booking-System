# TDD-tasks.md: Task-by-Task Red / Green / Refactor Plan

Follow `docs/agent.md` section 3 for every task. Test paths are under `backend/tests/` or `frontend/src/**/*.test.jsx`. Name tests `test_<unit>_<scenario>_<expected>`. Use real Postgres. Use the fixed clock fixture (`fixed_clock`) for anything time dependent. Helper factories live in `tests/factories.py` (plain functions: `make_user`, `make_admin`, `make_event`, `make_booking`).
"No TDD" tasks are scaffolding: still commit in small steps.

---
## Phase 0: Bootstrap and shared plumbing

### T0.1 Repo scaffold (no TDD)
Do: `.gitignore` (python, node, env, reports), `README.md` skeleton with the section headings required by the assessment (Project, Setup, Screenshots, Test report, My AI Usage, Assumptions, Limitations, Live links), `prompts/README.md` note ("owner places unedited exports here"), commit `docs/`, `docker-compose.yml` (postgres:16, db/user/password `tickets`, port 5432, named volume).

### T0.2 Django project on Postgres
Red: `test_database_is_postgresql` asserts `connection.vendor == "postgresql"`; `test_settings_use_utc_and_tz_aware` asserts `USE_TZ` and `TIME_ZONE == "UTC"`; `test_auth_user_model_is_accounts_user`.
Green: create `backend/` Django project, `config/settings.py` from env vars (`python-dotenv`, `dj-database-url`), `pytest.ini` (`DJANGO_SETTINGS_MODULE`, `--reuse-db` off, markers), `requirements.txt`, `.env.example`, empty apps `common`, `accounts` (with the custom User stub so `AUTH_USER_MODEL` works), `events`, `bookings` registered.
Refactor: split settings blocks with comments; no duplicated env parsing helpers.

### T0.3 Clock, domain exceptions, error envelope
Red:
- `test_system_clock_now_is_timezone_aware_utc`; `test_fixed_clock_returns_set_time`; `test_set_clock_override_is_reset_by_fixture` (fixture `fixed_clock` sets and resets).
- `test_domain_error_has_code_and_message`.
- `test_unknown_api_route_returns_404_envelope`; `test_method_not_allowed_returns_405_envelope`; `test_unauthenticated_request_returns_401_not_authenticated_envelope` (use a tiny test-only view); `test_validation_error_envelope_has_fields`; `test_unhandled_exception_returns_500_server_error_without_traceback`; each `DomainError` subclass maps to the HTTP status in architecture.md section 5 (table-driven).
Green: `common/clock.py`, `common/exceptions.py`, `common/error_handler.py` (+ `ApiNotFoundView` catch-all `/api/<path:rest>` route in `common/views.py`, `handler500` JSON for `/api/`), wire `EXCEPTION_HANDLER`, DRF defaults (JWT auth class, IsAuthenticated, JSON renderer/parser only), `conftest.py` with `api_client`, `fixed_clock`, factories.
Refactor: one mapping dict from exception class to status; no if-chains.

---
## Phase 1: Accounts and auth

### T1.1 User model
Red: `test_create_user_lowercases_and_strips_email`; `test_create_user_requires_email`; `test_email_unique_case_insensitive_at_db_level` (raises IntegrityError for `A@x.com` vs `a@x.com` created with bulk/raw path bypassing the manager); `test_create_superuser_sets_staff_and_superuser`; `test_user_has_no_username_field`; `test_username_field_is_email`; `test_str_returns_email`; `test_new_user_is_not_staff_by_default`.
Green: `User(AbstractUser)` per architecture.md, `UserManager`, `UniqueConstraint(Lower("email"))`, migration.
Refactor: manager helper `_create_user` shared.

### T1.2 Register API
Red (`tests/accounts/test_register_api.py`): `201_returns_user_and_tokens`; `response_never_contains_password`; `email_normalized_in_response`; `duplicate_email_case_insensitive_returns_400_fields_email`; `weak_password_returns_400_fields_password`; `missing_fields_each_return_400`; `invalid_email_format_400`; `name_too_long_400`; `is_staff_in_payload_is_ignored_user_not_staff`; `works_without_auth_header`; `issued_access_token_authenticates_a_protected_endpoint`.
Green: `RegisterSerializer` (Django password validators), `RegisterView`, urls `/api/auth/register`.
Refactor: token issuing in `accounts/tokens.py` shared with login.

### T1.3 Login API
Red: `200_returns_user_and_tokens`; `email_case_insensitive`; `wrong_password_401_invalid_credentials`; `unknown_email_401_same_message_as_wrong_password`; `inactive_user_401`; `missing_fields_400`; `response_user_has_is_staff_flag_true_for_staff`.
Green: `LoginSerializer` + `LoginView` using `authenticate(email=..., password=...)`, `InvalidCredentials` domain error.
Refactor: reuse token helper.

### T1.4 Refresh endpoint and token errors
Red: `refresh_returns_new_access`; `invalid_refresh_401_invalid_token`; `expired_access_token_on_protected_route_401_invalid_token` (use short-lifetime override or crafted token); `malformed_bearer_header_401`.
Green: wire SimpleJWT refresh (custom view for envelope), map `AuthenticationFailed`/`InvalidToken` to `invalid_token`.
Refactor: none expected; say so in commit body.

### T1.5 `seed_admin` command
Red: `creates_staff_user_from_args`; `reads_from_env_when_args_missing`; `idempotent_second_run_does_not_duplicate`; `existing_user_is_promoted_to_staff_and_password_updated`; `fails_with_clear_error_when_email_or_password_missing` (CommandError); `created_admin_can_login_via_api`.
Green: `management/commands/seed_admin.py` (`--email --password --name`, env fallback `ADMIN_EMAIL/ADMIN_PASSWORD/ADMIN_NAME`).
Refactor: extract `ensure_admin(email, password, name)` function into `accounts/services.py`.

---
## Phase 2: Event model and validation

### T2.1 Event model and DB constraints
Red (`tests/events/test_event_model.py`, `test_event_media_models.py`): `save_strips_and_uppercases_code`; `duplicate_code_raises_integrity_error`; `duplicate_code_differing_only_by_case_and_spaces_raises`; `blank_code_after_trim_rejected`; `db_rejects_negative_seats` (use `Event.objects.bulk_create` or `.update` to bypass `save`); `db_rejects_negative_price`; `db_rejects_non_normalized_code_inserted_via_bulk_create`; `default_ordering_by_starts_at_then_id`; `category_choices_come_from_single_constant` (6 categories: concert, conference, sports, theatre, comedy, movie); CR-02 text field defaults and length limits (`description`, `street_address`, `city`, `state`); `EventImage` and `EventPerformer` DB constraints.
Green: `Event` model + constraints + `CATEGORIES` constant + migration.
Refactor: constants into `events/constants.py`.

### T2.2 Event serializer validation
Red (`test_event_serializer.py`): `valid_payload_ok`; `naive_starts_at_rejected`; `starts_at_with_offset_normalized_to_utc`; `price_negative_rejected`; `price_three_decimals_rejected`; `price_too_large_rejected`; `seats_strict_integer_cases` (table: `"5"`, `5.5`, `true`, `-1`, `1000001`); `seats_zero_allowed_on_create`; `category_invalid_rejected`; `name_and_venue_blank_after_trim_rejected`; `code_duplicate_rejected_case_insensitive_with_field_error`; `code_too_long_rejected`; `update_keeps_own_code_valid`.
Green: `EventSerializer`/`EventWriteSerializer`, `common/validators.py` (`StrictIntegerField`, `AwareDateTimeField`, constants).
Refactor: share strict int field with bookings later.

### T2.3 Computed fields
Red: `has_started_false_before_start`; `has_started_true_at_exact_start` (start == now); `has_started_true_after`; `is_sold_out_when_zero_seats`; fields use injected clock.
Green: `has_started`, `is_sold_out` in the read serializer using `get_clock()`.
Refactor: put `is_started(event, clock)` rule in one place (`events/rules.py`) reused by services.

---
## Phase 3: Event read APIs

### T3.1 List events
Red (`test_event_list_api.py`): `anon_200` (CR-01 public browsing); `returns_only_upcoming_by_default`; `event_starting_exactly_now_excluded`; `ordered_by_start_then_id`; `include_past_true_returns_started_events_with_has_started_true`; `include_past_false_explicit_same_as_default`; `include_past_invalid_value_400`; `empty_returns_empty_array`; `response_shape_matches_api_md`.
Green: `selectors.upcoming_events(clock, include_past)`, `EventListView`.
Refactor: selector returns a queryset reusable by search.

### T3.2 Search events
Red (`test_event_search_api.py`): one test per filter alone (`name_contains_case_insensitive`, `venue_contains`, `category_exact`, `date_from_inclusive`, `date_to_inclusive_full_day`, `min_price_inclusive`, `max_price_inclusive`); `all_filters_combined`; `invalid_category_400`; `date_from_after_date_to_400`; `min_price_greater_than_max_400`; `non_numeric_price_400`; `bad_date_format_400`; `negative_price_400`; `defaults_to_upcoming_only`; `include_past_works_with_filters`; `unknown_params_ignored`; `search_route_not_captured_by_detail_route`; `anon_200` (CR-01 public browsing).
Green: `EventSearchParams` serializer + `selectors.search_events(params, clock)`, `EventSearchView`, URL order puts `search` before `<int:pk>`.
Refactor: build filters with a small list of `(param, Q-builder)` rules, not a long if-chain.

---
## Phase 4: Event admin write APIs

### T4.1 Create event
Red (`test_event_create_api.py`): `admin_201_returns_event`; `normal_user_403`; `anon_401`; `duplicate_code_400_fields_code`; `duplicate_code_case_and_whitespace_variants_400`; `missing_each_required_field_400` (6 required fields; `code` optional and auto-generated when omitted); `invalid_payloads_reuse_serializer_rules` (spot check); `past_starts_at_allowed`; `code_stored_normalized`; `integrity_error_race_on_code_returns_400_not_500` (patch to force IntegrityError); new CR-02 optional text fields (`description`, `street_address`, `city`, `state`).
Green: `EventService.create` (with DB-arbitrated code generation), `EventCreateView` with `IsStaffUser`.
Refactor: translate `IntegrityError` for code in one place.

### T4.2 Update event (PUT)
Red (`test_event_update_api.py`): `admin_200_full_replace`; `missing_each_required_field_400` (5 required fields; `code` optional and keeps existing when omitted; optional text fields reset to `""` when omitted); `seats_available_in_body_400_with_message`; `change_code_to_existing_400`; `keep_own_code_200`; `user_403`; `anon_401`; `unknown_id_404`; `update_does_not_touch_seats_available` (event seats 5 stays 5 even if stale value in object); `update_uses_update_fields_so_concurrent_seat_change_survives` (change seats via queryset update between load and save; assert seats preserved).
Green: `EventService.update` using `save(update_fields=[...])` of the six fields.
Refactor: share validation with create.

### T4.3 Delete event
Red (`test_event_delete_api.py`): `admin_204_removes_event`; `user_403`; `anon_401`; `unknown_404`. (The "has bookings -> 409" test is added in T5.6 once Booking exists.)
Green: `EventService.delete`, `EventDeleteView`.
Refactor: none expected.

### T4.4 Add seats
Red (`test_add_seats_api.py`): `admin_200_increments_and_returns_event`; `user_403`; `anon_401`; `unknown_404`; `seats_strict_integer_table` (0, -1, 1.5, "5", true, null, missing -> 400); `over_max_400`; `repeated_calls_accumulate`; `uses_single_atomic_update` (assert only one UPDATE via `CaptureQueriesContext` and no prior SELECT of seats).
Green: `EventService.add_seats` with `F()` update.
Refactor: none expected.

---
## Phase 5: Booking

### T5.1 Booking model
Red (`test_booking_model.py`): `db_rejects_zero_or_negative_tickets`; `db_rejects_total_not_equal_unit_times_tickets`; `db_rejects_cancelled_without_cancelled_at`; `db_rejects_confirmed_with_cancelled_at`; `db_rejects_invalid_status`; `event_fk_protect_blocks_event_delete`; `user_fk_protect`; `ordering_newest_first_in_selector`.
Green: `Booking` model + constraints + migration.
Refactor: status constants as `TextChoices`.

### T5.2 Ticket count validation
Red (`test_ticket_count_validation.py`): table-driven invalid: `0, -1, 1.5, 2.0, "2", "abc", true, false, null, [], {}, 2147483648`, missing key, non-JSON body -> 400 `fields.tickets`; valid: `1`, `2147483647` passes validation.
Green: `BookRequestSerializer` using `StrictIntegerField(min=1, max=INT32_MAX)`.
Refactor: reuse for `add-seats`.

### T5.3 Booking service: happy path
Red (`test_booking_service.py`): `book_decrements_seats_by_tickets`; `book_creates_confirmed_booking_with_user_event_tickets`; `unit_price_snapshot_equals_event_price`; `total_price_equals_price_times_tickets_decimal_exact` (e.g. 19.99 x 3); `booked_at_comes_from_clock`; `booking_exact_remaining_seats_leaves_zero`.
Green: `BookingService.book` per architecture.md section 4 (conditional UPDATE, then price read, then insert).
Refactor: extract `_diagnose_failed_reservation`.

### T5.4 Booking service: rules and atomicity
Red: `tickets_over_seats_raises_not_enough_seats_and_seats_unchanged_and_no_booking`; `sold_out_event_raises_not_enough_seats`; `started_event_raises_event_started`; `event_starting_exactly_now_raises_event_started`; `started_and_no_seats_reports_event_started`; `unknown_event_raises_not_found`; `failure_inserting_booking_rolls_back_seat_decrement` (patch `Booking.objects.create` to raise); `second_booking_same_user_same_event_allowed`; `admin_can_book`.
Green: guard branches and diagnosis.
Refactor: none unless duplication appears.

### T5.5 Book API
Red (`test_book_api.py`): `anon_401`; `201_returns_booking_shape`; `invalid_tickets_400_and_seats_unchanged`; `not_enough_seats_409_envelope`; `event_started_409`; `unknown_event_404`; `price_snapshot_survives_later_admin_price_change` (book, PUT price, GET bookings/me later shows old unit price once T6.3 exists; until then assert DB row); `event_seats_reflect_booking_in_list_api`.
Green: `BookView`, wiring.
Refactor: serializer for booking output shared with my-bookings.

### T5.6 Delete blocked by bookings
Red (add to `test_event_delete_api.py`): `delete_event_with_confirmed_booking_409_event_has_bookings`; `delete_event_with_only_cancelled_booking_409`; `event_still_exists_after_blocked_delete`.
Green: catch `ProtectedError` in `EventService.delete` -> `EventHasBookings`.
Refactor: none expected.

---
## Phase 6: Cancel and my bookings

### T6.1 Cancellation service
Red (`test_cancel_service.py`): `owner_can_cancel_sets_status_and_cancelled_at_from_clock`; `cancel_restores_tickets_to_seats`; `other_user_gets_not_booking_owner_and_nothing_changes`; `admin_cannot_cancel_other_users_booking`; `started_event_raises_event_started_and_nothing_changes`; `event_starting_exactly_now_raises_event_started`; `already_cancelled_raises_and_seats_not_restored_twice`; `unknown_booking_raises_not_found`; `lost_race_on_status_flip_raises_already_cancelled_without_restoring_seats` (simulate by flipping status via queryset between read and update using a hook/patch); `failure_restoring_seats_rolls_back_status_flip`; `check_order_not_found_then_owner_then_cancelled_then_started`.
Green: `CancellationService.cancel` per architecture.md.
Refactor: share started rule from `events/rules.py`.

### T6.2 Cancel API
Red (`test_cancel_api.py`): `anon_401`; `200_returns_cancelled_booking_can_cancel_false`; `other_users_booking_403`; `cancelled_twice_409_already_cancelled`; `started_409_event_started`; `unknown_404`; `event_list_shows_seats_restored`.
Green: `CancelView`.
Refactor: none expected.

### T6.3 My bookings
Red (`test_my_bookings_api.py`): `anon_401`; `returns_only_own_bookings`; `newest_first`; `includes_cancelled`; `can_cancel_true_for_future_confirmed`; `can_cancel_false_when_cancelled`; `can_cancel_false_when_event_started`; `embedded_event_summary_fields`; `empty_list`; `query_count_is_constant_for_1_and_20_bookings` (assert same `CaptureQueriesContext` count; use `select_related`).
Green: `selectors.bookings_for_user`, `MyBookingsView`.
Refactor: none expected.

---
## Phase 7: Concurrency and hardening

Use `@pytest.mark.django_db(transaction=True)`, `concurrent.futures.ThreadPoolExecutor`, a `threading.Barrier` so threads start together, and close each thread's DB connection in a `finally` (`django.db.connection.close()`). Each worker uses its own user.

### T7.1 No overselling (headline test)
Red: `test_50_parallel_single_ticket_bookings_for_10_seats_exactly_10_succeed`: assert 10 successes, 40 `not_enough_seats`, event seats == 0, 10 confirmed booking rows, `SUM(tickets) == 10`. Also run via the HTTP API client variant with 20 threads for 5 seats.
Green: should already pass because of the conditional UPDATE. If it fails, fix the service, never the test.
Refactor: extract test helper `run_in_parallel(callables)`.
Gate: run this test 20 times in a loop locally; log the result in memory.md.

### T7.2 Mixed ticket sizes
Red: `test_parallel_bookings_with_mixed_sizes_never_exceed_capacity` (sizes 1 to 4, capacity 25, 60 threads); assert invariant `seats_available + SUM(confirmed tickets) == 25` and `seats_available >= 0`.

### T7.3 Concurrent double cancel
Red: `test_parallel_cancels_of_same_booking_only_one_succeeds_and_seats_restored_once` (10 threads); assert exactly one success, rest `already_cancelled`, seats increased by tickets exactly once.

### T7.4 Mixed operations invariant
Red: `test_parallel_book_cancel_and_add_seats_keep_invariant`: threads randomly book, cancel own bookings, and admin add-seats. Assert `seats_available + SUM(confirmed tickets) == initial + total_added` and no negative seats. Use a fixed random seed.
Also `test_concurrent_put_and_booking_do_not_lose_seat_updates`.

### T7.5 Coverage gaps
Run `pytest --cov=apps --cov-report=term-missing`. Add tests for uncovered branches. Thresholds: overall >= 90% (`--cov-fail-under=90` in `pytest.ini`), `services/` and `common/` 100%. Remove dead code instead of testing it.

### T7.6 Auth and robustness matrix
Red: table-driven `test_endpoint_permission_matrix` covering every endpoint x anon/user/admin per updated CR-01 api.md section 7 (`GET /api/events` and `GET /api/events/search` -> 200 for anon); `invalid_json_body_returns_400_envelope`; `non_object_json_body_returns_400`; `wrong_content_type_returns_400_or_415_envelope`; `no_endpoint_returns_500_for_fuzzed_inputs` (strings, huge numbers, unicode, nulls on every body field).
Green: fix whatever fails. Refactor as needed.

---
## Phase 8: Backend deployment prep and seeds

### T8.1 Production settings
Red: `test_settings_read_database_url_and_ssl_flag`; `test_cors_origins_from_env`; `test_allowed_hosts_from_env`; `test_debug_false_enables_secure_defaults` (use `override_settings`/importlib reload helper); `test_secret_key_required_when_debug_false`.
Green: finalize `settings.py` (whitenoise, static root, secure cookies/headers when not DEBUG, `SECURE_PROXY_SSL_HEADER` for Render), `build.sh`, `render.yaml` (free web + free Postgres, env var declarations with `sync: false` for secrets), `gunicorn` in requirements.
Refactor: none expected. OWNER: deploy to Render and give the URL.

### T8.2 `seed_demo_events`
Red: `creates_n_events_with_future_dates_relative_to_clock`; `covers_all_categories`; `includes_one_sold_out_and_one_low_seat_event`; `idempotent_by_code`.
Green: management command with realistic names/venues (no lorem ipsum).
Refactor: data list in a module constant.

---
## Phase 9: Frontend foundation and auth screens

### T9.1 Scaffold (no TDD for config)
Do: Vite React app, Tailwind 3 with tokens from `design.md`, `@fontsource/inter`, `lucide-react`, React Router, Vitest + RTL + jsdom, dev proxy `/api` -> `http://localhost:8000`, `.env.example`, `vercel.json` rewrite. Red/green only for: `App renders login route when logged out` smoke test.

### T9.2 API client
Red: `sends_json_and_bearer_token`; `omits_auth_for_public_calls`; `parses_error_envelope_into_ApiError`; `network_failure_becomes_network_error`; `non_json_error_response_handled`; `builds_query_string_skipping_empty_values`; `204_returns_null`.
Green: `api/client.js` + `api/*.js` modules.
Refactor: none expected.

### T9.3 Auth context and guards
Red: `login_stores_session_and_exposes_user`; `logout_clears_storage_and_state`; `restores_session_from_storage`; `corrupt_storage_is_ignored`; `/` is public while `/bookings` uses `ProtectedRoute`; `ProtectedRoute_redirects_anonymous_to_login_with_from`; `ProtectedRoute_renders_children_when_authenticated`; `isAdmin_reflects_is_staff`.
Green: `AuthContext`, `ProtectedRoute`.

### T9.4 Login and register pages
Red: `login_submits_and_navigates`; `login_shows_invalid_credentials_banner`; `register_maps_field_errors_to_inputs`; `submit_disabled_while_loading`; `client_validation_blocks_empty_and_bad_email`; `logged_in_user_redirected_away`.
Green: pages + `Input`, `Button`, `ErrorBanner`.
Refactor: shared `AuthLayout`.

---
## Phase 10: Events dashboard, search, booking

### T10.1 EventCard
Red: `shows_name_venue_price_date_category`; `book_button_enabled_for_open_future_event`; `anonymous_book_click_navigates_to_login`; `book_disabled_labeled_Sold_out`; `book_disabled_labeled_Started`; `low_seats_warning_at_10_or_fewer`; `admin_controls_hidden_for_users`; `admin_controls_visible_for_admin_with_accessible_names`.
### T10.2 EventsPage and grid
Red: `events_load_with_no_session`; `shows_skeletons_then_events`; `shows_empty_state_with_clear_filters`; `shows_error_banner_with_retry`; `slow_load_shows_waking_server_hint` (fake timers).
### T10.3 EventFilters
Red: `typing_in_name_debounces_350ms`; `category_change_triggers_search_immediately`; `date_and_price_ranges_sent_as_params`; `invalid_ranges_show_inline_error_and_do_not_fetch`; `clear_resets_all`; `include_past_toggle_sends_flag`; `filters_sync_to_url`.
### T10.4 BookDialog
Red: `stepper_respects_min_1_and_max_seats`; `live_total_uses_integer_cents` (19.99 x 3 = 59.97); `submits_integer_tickets_not_string`; `success_closes_toast_and_refreshes`; `not_enough_seats_error_shown_and_list_refetched`; `event_started_error_shown`; `focus_trapped_and_escape_closes`.
Green/Refactor for each: implement components per `ui.md`; extract `lib/money.js`, `lib/format.js`.

---
## Phase 11: My Bookings
### T11.1
Red: `lists_bookings_newest_first_with_status_badges`; `cancel_button_only_when_can_cancel`; `cancel_opens_confirm_then_calls_api_and_updates_row`; `cancelled_booking_dimmed_without_cancel_button`; `empty_state_has_browse_link`; `already_cancelled_error_refetches`.

---
## Phase 12: Admin UI
### T12.1 EventFormDialog
Red: `create_mode_has_seats_field_edit_mode_hides_it`; `edit_prefills_local_datetime_from_utc`; `submit_converts_local_datetime_to_utc_iso`; `maps_duplicate_code_error_to_code_input`; `client_validation_mirrors_api`; `success_calls_onSaved`.
### T12.2 AddSeatsDialog
Red: `rejects_zero_negative_and_non_integer_client_side`; `submits_integer`; `shows_server_error`; `updates_card_seats_on_success`.
### T12.3 Delete
Red: `confirm_required_before_delete`; `409_shows_cannot_delete_message_and_keeps_card`; `success_removes_card`.

---
## Phase 13: Polish and refresh
### T13.1 Refresh-on-401 interceptor
Red: `401_invalid_token_triggers_one_refresh_then_retries_request`; `parallel_401s_share_single_refresh_call`; `refresh_failure_logs_out_and_redirects_with_session_expired_message`; `non_401_errors_do_not_trigger_refresh`; `retry_happens_at_most_once`.
Green: `onUnauthorized` hook in `api/client.js` + `AuthContext` wiring.
### T13.2 Polish pass (no new features)
Do: responsive check at 360, 768, 1280 px; keyboard and focus audit; reduced-motion; consistent empty/loading/error states; page titles; 404 page; remove console noise. Add tests only for bugs found.

---
## Phase 14: Deployment, README, final checks

### T14.1 Config
Do: confirm `vercel.json`, `.env.example`, `render.yaml`. After OWNER deploys: set `CORS_ALLOWED_ORIGINS`, `VITE_API_BASE_URL`; record URLs in memory.md.
### T14.2 README
Write: project explanation, architecture summary and concurrency approach, local setup (backend, frontend, Windows and macOS/Linux commands), demo admin credentials (from owner), assumptions and limitations (copy from project_documentation.md), API summary, "Test report" (paste `pytest -v --cov` summary table, counts, coverage %, and the frontend test summary; include date), screenshots section (OWNER supplies images; agent adds `docs/screenshots/` references), "My AI Usage" skeleton with tools (Claude for planning/review briefs, Google Antigravity for implementation), how each was used, a reflection placeholder for the owner to finish in his own words, live links, and a note pointing to `prompts/`.
### T14.3 Final verification
Checklist: fresh clone setup works from README only; full backend and frontend suites pass; coverage thresholds hold; commit log shows test -> feat -> refactor rhythm; every AI commit has the trailer (`git log --format=%B | grep -c Co-authored-by` vs commit count; list exceptions); live smoke test (register, login, search, book, cancel, admin create/edit/add seats/delete); `prompts/` reminder to the owner.

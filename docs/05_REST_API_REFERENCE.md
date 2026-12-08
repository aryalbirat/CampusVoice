# 05. Backend Module Map & REST API Reference

Verified directly against `backend/app/main.py`, `backend/app/schemas.py`, and all five routers in `backend/app/routers/`. The API serves JSON at `http://127.0.0.1:8000/api/*` (proxied same-origin via `/api` in Vite and Nginx). Clients authenticate using either the `HttpOnly` `campusvoice_session` cookie (paired with `X-CampusVoice-Request: 1` on mutating requests) or `Authorization: Bearer <token>`. Interactive docs are served at `/docs` and the offline-compatible OpenAPI 3.1 schema at `/openapi.json`.

---

## 1. Backend Module Map (`backend/`)

| File Path | Responsibility |
| :--- | :--- |
| `backend/app/main.py` | FastAPI app (`version="1.0.0"`), startup `lifespan` (`initialize_database`), explicit CORS allowlist, `protect_responses` middleware (`Content-Length` upload guard + security headers), scrubbed `422` validation handler, router registration, and `GET /api/health`. |
| `backend/app/database.py` | `DATA_DIR` / `UPLOAD_DIR` / `DB_PATH` resolution, SQLAlchemy engine (`hide_parameters=True`), SQLite `connect` hook (`PRAGMA foreign_keys=ON`, `wilson_score` UDF), `SessionLocal`, `get_db`, and `lock_writes` (`BEGIN IMMEDIATE`). |
| `backend/app/models.py` | 10 SQLAlchemy ORM table definitions, `RoleEnum`, `StatusEnum`, `PriorityEnum`, relationships, composite PKs, `CHECK` constraints, and `utc_now()`. |
| `backend/app/schemas.py` | Strict Pydantic v2 contracts (`extra="forbid"`, `StrictBool`, bcrypt byte validator, UTC offset serializer, server-computed UI capability flags on `ComplaintDetailOut`). |
| `backend/app/initialize.py` | Idempotent schema creation, 6-category SWSC `CATALOG`, and additive migrations (`PRAGMA user_version` `0 → 1 → 2` with `> 2` downgrade guard). |
| `backend/app/auth.py` | Secret-key loader, Passlib bcrypt cost-12 hashing, HS256 JWT encode/decode, `HttpOnly; SameSite=Strict` cookie helper, `X-CampusVoice-Request` CSRF check, `session_version` verification, `require_unchanged_session`, RBAC dependencies, and `create_user`. |
| `backend/app/scoring.py` | `score_priority`, `normalize`, `sequence_similarity`, `wilson_score`, `KEYWORD_TIERS`, `PRIORITY_BANDS`, and `DUPLICATE_THRESHOLD = 0.68`. |
| `backend/app/utils.py` | `generate_reference_code`, `public_complaints` scope filter, `find_possible_duplicate`, `OPEN_STATUSES`, `sla_hours_for_priority`, and `is_sla_breached`. |
| `backend/app/seed.py` | Standalone CLI supporting `--demo` (non-destructive 7-user / 6-case seed) and `--admin EMAIL` (interactive administrator provisioning). |
| `backend/app/routers/auth_router.py` | Registration, login (blocking legacy default credentials), logout, `/me`, and private study-profile updates (5 endpoints). |
| `backend/app/routers/complaints_router.py` | Categories, intake + magic-byte upload validation, public/owner/queue lists, batch vote-state, visibility-scoped detail, attachment download, pending edit/withdraw, voting, discussion, staff lifecycle/replies, and admin reassignment (17 endpoints). |
| `backend/app/routers/analytics_router.py` | Public summary counters and staff/admin public-only operational analytics (2 endpoints). |
| `backend/app/routers/admin_router.py` | Department CRUD, staff directory/creation/reassignment, student directory/suspension, and comment moderation queue (10 endpoints). |
| `backend/app/routers/notifications_router.py` | Paginated owner-scoped notifications and mark-read endpoint (2 endpoints). |
| `backend/evaluate_algorithms.py` | Reproducible CLI evaluating `scoring.py` against `backend/evaluation/fixtures.json`. |
| `backend/tests/test_workflows.py` | 10 live-HTTP end-to-end workflow, concurrency, RBAC, and security tests against a real Uvicorn subprocess. |
| `backend/tests/test_migration.py` | 3 isolated SQLite additive & legacy DB file migration tests (`legacy_schema.sql` `v0 → v2`, `v1 → v2`, and dual-file conflict guard). |

---

## 2. Complete REST API Endpoint Reference (All 37 Endpoints)

| # | Method | Endpoint | Auth / Role | Request Contract & Core Behavior | Key Status Codes |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/health` | Public | Returns `{"status": "ok", "service": "CampusVoice – SWSC"}`. | `200` |
| 2 | `POST` | `/api/auth/register` | Public | JSON `name` (2–100), `email`, `password` (10–72 UTF-8 bytes), optional `study_profile`. Creates `citizen` role, sets cookie, returns `Token`. | `201`, `409`, `422` |
| 3 | `POST` | `/api/auth/login` | Public | JSON `email`, `password` (1–72 bytes). Rejects inactive accounts & legacy default credentials; sets cookie, returns `Token`. | `200`, `401`, `422` |
| 4 | `POST` | `/api/auth/logout` | Header `X-CampusVoice-Request: 1` | Clears `campusvoice_session` cookie (`path=/api`). | `204`, `403` |
| 5 | `GET` | `/api/auth/me` | Signed in | Returns `SessionUserOut` (account, optional `department`/`department_id`, and caller's private `study_profile`). | `200`, `401` |
| 6 | `PUT` | `/api/auth/study-profile` | Student (`citizen`) | JSON optional `programme` (`BCA`/`BBM`/`BBS`/`BSW`/`Other`), `semester` (strict int `1–8`), `academic_year` (strict int `1–4`). All-null clears row. | `200`, `401`, `403`, `422` |
| 7 | `GET` | `/api/complaints/categories` | Public | Lists categories alphabetically with `base_weight`, default `department`, and `requires_restricted`. | `200` |
| 8 | `POST` | `/api/complaints` | Student (`citizen`) | Form `title` (5–160), `description` (15–2000), `category_id`, optional `location_text` (≤180), `is_anonymous`, `is_restricted`, optional PNG/JPEG `image` (≤5 MiB). Auto-routes, scores priority & duplicate, writes file, creates initial timeline. | `201`, `401`, `403`, `404`, `411`, `413`, `415`, `422`, `503` |
| 9 | `GET` | `/api/complaints` | Public | Paginated (`page` 1–100000, `page_size` 1–100, default 12) public non-withdrawn list. Filters: `status`, `category_id`, `priority`, `department`, `search`. Sorts: `priority` (default), `community` (SQL Wilson), `newest`, `oldest`, `upvotes`. | `200`, `422` |
| 10 | `GET` | `/api/complaints/mine` | Student (`citizen`) | Paginated (default `20`) owned cases (incl. restricted & withdrawn) ordered newest first, plus `status_totals` across all owned rows. | `200`, `401`, `403` |
| 11 | `GET` | `/api/complaints/queue` | Staff / Admin | Paginated (default `20`) authorized queue (`staff`: own `department_id`, non-restricted unless `handles_restricted`; `admin`: college-wide; includes `withdrawn` if unfiltered). Filters: `status`, `search`. Sorts: `priority` (default), `activity` (`updated_at DESC`). | `200`, `401`, `403` |
| 12 | `GET` | `/api/complaints/vote-state` | Student (`citizen`) | Accepts 1–12 repeated `ids` query params; returns `{complaint_id: 1 \| -1 \| null}` only for eligible open public non-owned complaints. | `200`, `401`, `403`, `422` |
| 13 | `GET` | `/api/complaints/{complaint_id}` | Visibility-scoped | Returns `ComplaintDetailOut` with server UI capability flags (`can_vote`, `can_edit`, `can_withdraw`, `allowed_statuses`, `can_respond`, `can_reassign`). Returns `404` for unauthorized restricted/withdrawn cases; omits timeline/duplicate/attachment for public non-owners. | `200`, `404` |
| 14 | `GET` | `/api/complaints/{complaint_id}/discussion` | Public | Paginated (20/page, `id DESC`) published (`hidden_at IS NULL`) discussion comments on a public non-withdrawn case. Omits `author_id`. | `200`, `404` |
| 15 | `POST` | `/api/complaints/{complaint_id}/discussion` | Student (`citizen`) | JSON `message` (1–1500), `is_anonymous` (`StrictBool`, default `True`). Open public cases only; anonymous case owners always post as `"Anonymous student"`. | `201`, `401`, `403`, `404`, `409`, `422` |
| 16 | `GET` | `/api/complaints/{complaint_id}/attachment` | Owner / Handler | Streams verified local PNG/JPEG (UUID filename regex, non-symlink, 8-byte magic signature check) with `media_type="application/octet-stream"`. | `200`, `401`, `404` |
| 17 | `PATCH` | `/api/complaints/{complaint_id}` | Student Owner | JSON `title`, `description`, optional `location_text`. Allowed only while `pending` with `0` upvotes and `0` downvotes; re-scores priority & duplicate and logs timeline update. | `200`, `401`, `403`, `404`, `409`, `422` |
| 18 | `DELETE` | `/api/complaints/{complaint_id}` | Student Owner | Withdraws a `pending` complaint (`status = withdrawn`), logs timeline entry, preserves history. | `204`, `401`, `403`, `404`, `409` |
| 19 | `PUT` | `/api/complaints/{complaint_id}/vote` | Eligible Student | JSON `{"value": 1}` or `{"value": -1}` (strict int, rejects booleans). Idempotent upsert under `BEGIN IMMEDIATE`; returns refreshed `ComplaintDetailOut`. | `200`, `401`, `403`, `404`, `422` |
| 20 | `DELETE` | `/api/complaints/{complaint_id}/vote` | Eligible Student | Deletes caller's vote row if present; idempotent; returns refreshed `ComplaintDetailOut`. | `200`, `401`, `403`, `404` |
| 21 | `PATCH` | `/api/complaints/{complaint_id}/status` | Assigned Handler / Admin | JSON `status`, optional `message` (1–1500). Enforces `NEXT_STATUSES`; sets `resolved_at` on `resolved`; adds timeline update & owner notification. | `200`, `401`, `403`, `404`, `409`, `422` |
| 22 | `POST` | `/api/complaints/{complaint_id}/comment` | Assigned Handler / Admin | JSON `message` (1–1500). Open cases only; adds official timeline update & owner notification. | `200`, `401`, `403`, `404`, `409`, `422` |
| 23 | `PATCH` | `/api/complaints/{complaint_id}/assignment` | Admin | JSON `department_id` (`> 0`). Open cases only; requires `department.handles_restricted == case.is_restricted`; logs timeline & notifies owner. | `200`, `401`, `403`, `404`, `409`, `422` |
| 24 | `GET` | `/api/analytics/public` | Public | Public non-withdrawn `total_complaints`, `resolved`, `in_progress`, `pending`, and case-insensitive sorted `departments` list. | `200` |
| 25 | `GET` | `/api/analytics` | Staff / Admin | `AnalyticsOut` (public non-withdrawn only: totals, `by_status`, `by_priority`, `by_category`, `by_department`, `department_performance`, `trend_last_14_days` UTC, `avg_resolution_hours`, `sla_breaches`), dept-scoped for `staff` and college-wide for `admin`. | `200`, `401`, `403` |
| 26 | `GET` | `/api/admin/departments` | Admin | Lists all departments ordered by `name`. | `200`, `401`, `403` |
| 27 | `POST` | `/api/admin/departments` | Admin | JSON `name` (2–100). Creates non-restricted department (`NOCASE` unique). | `201`, `401`, `403`, `409`, `422` |
| 28 | `PATCH` | `/api/admin/departments/{department_id}` | Admin | JSON `name` (2–100). Renames existing department while preserving stable ID. | `200`, `401`, `403`, `404`, `409`, `422` |
| 29 | `GET` | `/api/admin/staff` | Admin | Lists all `staff` accounts ordered by `name, id`. | `200`, `401`, `403` |
| 30 | `POST` | `/api/admin/staff` | Admin | JSON `name`, `email`, `password` (10–72 bytes), `department_id`. Provisions `staff` account. | `201`, `401`, `403`, `404`, `409`, `422` |
| 31 | `PATCH` | `/api/admin/staff/{user_id}` | Admin | JSON `department_id`. Reassigns an existing `staff` account to another department. | `200`, `401`, `403`, `404`, `422` |
| 32 | `GET` | `/api/admin/students` | Admin | Paginated (20/page) `citizen` directory with optional `search` (name/email). Omits `study_profile` & `session_version`. | `200`, `401`, `403` |
| 33 | `PATCH` | `/api/admin/students/{user_id}/access` | Admin | JSON `is_active` (`StrictBool`). Suspends or restores `citizen` account and increments `session_version` on change. | `200`, `401`, `403`, `404`, `422` |
| 34 | `GET` | `/api/admin/comments` | Admin | Paginated (20/page) public-case moderation queue filtered by `state=published` (default) or `state=hidden`. | `200`, `401`, `403`, `422` |
| 35 | `PATCH` | `/api/admin/comments/{comment_id}` | Admin | JSON `hidden` (`StrictBool`). Hides or restores a public-case comment, recording `hidden_at`, `moderated_at`, and `moderator_id`. | `200`, `401`, `403`, `404`, `422` |
| 36 | `GET` | `/api/notifications` | Student (`citizen`) | Lists caller's notifications (`id DESC`, 20/page). | `200`, `401`, `403` |
| 37 | `PATCH` | `/api/notifications/{notification_id}` | Student (`citizen`) | Marks owned notification read (`read_at = utc_now()`); returns `404` for other students' IDs. | `200`, `401`, `403`, `404` |

---

## 3. Shared API Conventions & Error Semantics

- **Standard Computed Fields:** Every `ComplaintOut` summary includes live `is_overdue` (SLA breach check) and `comment_count` (published public comments only; `0` for restricted/withdrawn cases).
- **Timestamp Format:** All response datetimes include explicit UTC offsets (`+00:00`) enforced by `schemas.utc_timestamp`.
- **Standard Status Codes:**
  - `401`: Missing, expired, malformed, or `session_version`-revoked credentials.
  - `403`: Role mismatch, ineligible vote, unassigned staff mutation, or missing `X-CampusVoice-Request: 1` header on cookie writes.
  - `404`: Missing resource OR existence concealment for unauthorized restricted/withdrawn cases, attachments, edits, withdrawals, and notifications.
  - `409`: Invalid lifecycle transition, closed-case comment/reassignment, privacy-incompatible reassignment, editing a voted/non-pending case, or email/department uniqueness conflict.
  - `411` / `413` / `415`: Missing `Content-Length`, payload `> 5 MiB + 64 KiB` or image `> 5 MiB`, and non-PNG/JPEG or mismatched MIME attachment.
  - `422`: Validation failure (`extra="forbid"`, type mismatch, length bounds) with raw `input` values stripped to prevent secret echoing.
  - `503`: Restricted complaint submitted when no department has `handles_restricted = True`.

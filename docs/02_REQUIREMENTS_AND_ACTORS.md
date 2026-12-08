# 02. System Analysis, Actors & Requirements Specification

All roles, permissions, functional requirements, non-functional requirements, and feature completion statuses below are verified directly against `backend/app/auth.py`, `backend/app/models.py`, `backend/app/routers/*.py`, and `frontend/src/`.

---

## 1. Actor & Role Permission Matrix

Internal database role enums (`models.RoleEnum`) are `citizen` (Student), `staff` (Department Officer), and `admin` (Administrator). **Student Support** is represented as a `staff` account assigned to a `Department` row with `handles_restricted = True` (seeded as `Student Support`).

| Capability / Operation | Public / Guest | Student (`citizen`) | Department Staff (`handles_restricted = False`) | Student Support (`handles_restricted = True`) | Administrator (`admin`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Browse, search, filter & sort public non-withdrawn feed (`GET /api/complaints`) | Yes | Yes | Yes | Yes | Yes |
| View public aggregate totals & active departments (`GET /api/analytics/public`) | Yes | Yes | Yes | Yes | Yes |
| View category catalog (`GET /api/complaints/categories`) | Yes | Yes | Yes | Yes | Yes |
| Read published public student comments (`GET /api/complaints/{id}/discussion`) | Yes | Yes | Yes | Yes | Yes |
| Self-register student account (`POST /api/auth/register`) | Yes | — | — | — | — |
| Save, update, or clear private study profile (`PUT /api/auth/study-profile`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Submit grievance & optional PNG/JPEG attachment (`POST /api/complaints`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| View own complaint history incl. restricted & withdrawn (`GET /api/complaints/mine`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Edit own pending complaint when `0` upvotes & `0` downvotes (`PATCH /api/complaints/{id}`) | No (`401`) | Owner only (`404` other / `409` ineligible) | No (`403`) | No (`403`) | No (`403`) |
| Withdraw own pending complaint (`DELETE /api/complaints/{id}`) | No (`401`) | Owner only (`404` other / `409` non-pending) | No (`403`) | No (`403`) | No (`403`) |
| Vote (`+1`/`-1`/switch/remove) on open public non-owned cases (`PUT`/`DELETE .../vote`) | No (`401`) | Yes (eligible only) | No (`403`) | No (`403`) | No (`403`) |
| Post public discussion comment on open public cases (`POST .../discussion`) | No (`401`) | Yes (active session) | No (`403`) | No (`403`) | No (`403`) |
| Read & mark own notifications read (`GET`/`PATCH /api/notifications`) | No (`401`) | Owner only (`404` other) | No (`403`) | No (`403`) | No (`403`) |
| View restricted or withdrawn case detail (`GET /api/complaints/{id}`) | No (`404`) | Owner only (`404` others) | No (`404`) | Assigned dept only (`404` others) | Yes (all) |
| View official timeline & advisory duplicate suggestion on `GET /api/complaints/{id}` | No (empty/null) | Owner only | Assigned non-restricted | Assigned cases (incl. restricted) | Yes (all) |
| Download complaint attachment (`GET /api/complaints/{id}/attachment`) | No (`401`) | Owner only (`404` others) | Assigned non-restricted (`404` others) | Assigned cases (`404` others) | Yes (all) |
| View authorized operational case queue (`GET /api/complaints/queue`) | No (`401`) | No (`403`) | Assigned dept, non-restricted | Assigned dept, public + restricted | College-wide (all) |
| Advance lifecycle status & post official response (`PATCH .../status`, `POST .../comment`) | No (`401`) | No (`403`) | Assigned dept, non-restricted (`403`/`404` others) | Assigned dept (`403`/`404` others) | Yes (all open valid transitions) |
| View public operational analytics (`GET /api/analytics`) | No (`401`) | No (`403`) | Own dept (public only) | Own dept (public only) | College-wide (public only) |
| Reassign open case to privacy-compatible dept (`PATCH .../assignment`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes (`409` if closed/mismatch) |
| Create/rename departments; list/create/reassign staff (`/api/admin/departments`, `/staff`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |
| Search student directory & suspend/reinstate student access (`/api/admin/students`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |
| View moderation queue & hide/restore public comments (`/api/admin/comments`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |

---

## 2. Functional Requirements Specification

| Req. ID | Domain | Verified System Requirement | Code Anchor |
| :--- | :--- | :--- | :--- |
| **FR-1** | **Registration & Authentication** | Guests may register student accounts (`citizen` role enforced server-side; extra fields such as `role` rejected via `extra="forbid"`) with name (`2–100` chars), case-insensitive unique email, password (`10–72` UTF-8 bytes, no NUL byte), and optional `study_profile`. Login checks active status, blocks known legacy default passwords, and returns a 2-hour HS256 bearer token plus an `HttpOnly; SameSite=Strict` cookie. | `auth_router.py`, `auth.py`, `schemas.py` |
| **FR-2** | **Private Study Profile** | Signed-in students may save, edit, or clear optional `programme` (`BCA`, `BBM`, `BBS`, `BSW`, `Other`), `semester` (`1–8`), and `academic_year` (`1–4`). Returned only to the owning student via `GET /api/auth/me` and omitted from public responses and administrator student directories. | `auth_router.py:51-69`, `models.py:82-92`, `StudyProfile.jsx` |
| **FR-3** | **Structured Grievance Intake** | Authenticated students submit grievances (`title` 5–160 chars, `description` 15–2000 chars, `category_id`, optional `location_text` ≤ 180 chars, `is_anonymous`, `is_restricted`, optional PNG/JPEG `image ≤ 5 MiB`). Each case receives a unique `SWSC-YYMM-XXXXXXXXXXXX` reference and initial `pending` timeline update transactionally. | `complaints_router.py:145-207`, `utils.py:12-13`, `Submit.jsx` |
| **FR-4** | **Automatic Routing** | Public cases route automatically to `category.department_ref`. Any complaint marked `is_restricted = True`—or filed under a category whose default department has `handles_restricted = True` (`Student Welfare`)—enforces `is_restricted = True` and routes to the designated restricted-handling office (`Student Support`). | `complaints_router.py:174-183`, `initialize.py:7-15` |
| **FR-5** | **Orthogonal Anonymity & Confidentiality** | `is_anonymous` redacts `reporter_name` (`None`) on all API responses while preserving `reporter_id` internally for ownership, editing, withdrawal, and notifications. `is_restricted` restricts visibility and attachment access to owner, assigned restricted staff, and admins, returning `404` to all other callers and excluding the case from public feeds, search, voting, duplicate checks, discussion, and analytics. | `complaints_router.py:45-122`, `utils.py:16-18` |
| **FR-6** | **Guarded Owner Edit & Withdrawal** | Owners may edit (`PATCH /api/complaints/{id}`) `title`, `description`, and `location_text` only when `status == pending` and `upvotes == 0 && downvotes == 0`; edits recompute priority/duplicate fields and log an update. Owners may withdraw (`DELETE /api/complaints/{id}`) any `pending` case, transitioning status to `withdrawn` and hiding it from public views while preserving personal history. | `complaints_router.py:383-417`, `ReportDetail.jsx:107-136` |
| **FR-7** | **Public Feed Search, Filter, Sort & Pagination** | Public non-withdrawn complaints support case-insensitive substring search (`title`, `description`, `reference_code`), filtering (`status`, `category_id`, `priority`, `department`), sorting (`priority`, `community` via SQL Wilson score, `newest`, `oldest`, `upvotes`), and 1-based pagination (`page_size` 1–100; UI default 9) synchronized with URL query parameters. | `complaints_router.py:235-268`, `Reports.jsx` |
| **FR-8** | **Account-Backed Community Voting** | Signed-in students may upvote (`+1`), downvote (`-1`), switch direction, or remove their vote on open public complaints authored by other accounts. Self-voting, staff/admin voting, closed/restricted/withdrawn voting, and duplicate `(complaint_id, voter_id)` rows are prevented. Batch eligibility/state is exposed via `GET /api/complaints/vote-state` (1–12 IDs). | `complaints_router.py:94-96, 304-319, 420-448`, `models.py:162-167` |
| **FR-9** | **Public Student Discussion** | Visitors read published (`hidden_at IS NULL`) discussion comments on public non-withdrawn complaints (20/page, newest first). Active students post comments (`1–1500` chars, `is_anonymous` default `True`) on open public cases. An anonymous complaint's owner is always rendered as `"Anonymous student"`. Closed cases become read-only (`409`); restricted/withdrawn cases return `404`. | `complaints_router.py:328-361`, `CommunityDiscussion.jsx` |
| **FR-10** | **Priority Scoring & SLA Tracking** | Intake and eligible edits compute `priority_score` (`0–100`) and `priority` (`low`/`medium`/`high`/`critical`) from category base weight and strongest urgency keyword tier with safety floors, completely isolated from votes. Open cases exceeding their tier SLA (`24h`/`72h`/`168h`/`336h`) are flagged `is_overdue = True` and tallied in `sla_breaches`. | `scoring.py:5-25`, `utils.py:33-41` |
| **FR-11** | **Advisory Duplicate Detection** | Public intake and eligible public edits compare normalized `title + description` against up to 50 recent open public same-category cases (excluding self) using `SequenceMatcher` and store `possible_duplicate_of` and `duplicate_similarity` when ratio `≥ 0.68`. Advisory only; never auto-merges; visible only to owner/handler while target stays public. | `scoring.py:28-36`, `utils.py:21-30`, `complaints_router.py:105-110` |
| **FR-12** | **Department Queue & Strict Lifecycle** | Staff view an authorized queue scoped to their `department_id` (excluding restricted cases unless `handles_restricted = True`), sortable by `priority` or `activity` (`updated_at DESC`). Assigned staff and admins advance status strictly along `NEXT_STATUSES` (`pending → acknowledged/rejected`, `acknowledged → in_progress/rejected`, `in_progress → resolved/rejected`), setting `resolved_at` on resolution, and add official timeline responses on open cases. | `complaints_router.py:20-24, 284-301, 451-489` |
| **FR-13** | **In-App Student Notifications** | Status changes, official staff replies, and admin reassignments transactionally create `Notification` rows for `complaint.reporter_id`. Students list their notifications (20/page, newest first) and mark individual owned notifications read (`read_at`). | `complaints_router.py:125-128`, `notifications_router.py`, `MyReports.jsx:122-141` |
| **FR-14** | **Scoped & College-Wide Analytics** | `GET /api/analytics` computes public-only totals, status/priority/category/department breakdowns, 14-day UTC filed vs. resolved trends, overall & per-department mean resolution hours, and open SLA breach counts—scoped to the staff member's department or college-wide for administrators. | `analytics_router.py`, `Dashboard.jsx` |
| **FR-15** | **Department, Staff & Assignment Admin** | Administrators create and rename departments (`NOCASE` unique, stable integer IDs), list and provision `staff` accounts linked to departments, update staff department assignments, and reassign open cases to privacy-compatible departments (`department.handles_restricted == case.is_restricted`). | `admin_router.py:14-66`, `complaints_router.py:491-506`, `Administration.jsx` |
| **FR-16** | **Student Access & Comment Moderation** | Administrators search the student directory (`GET /api/admin/students`), suspend or reinstate student accounts (`PATCH /api/admin/students/{id}/access`) incrementing `session_version` to revoke prior sessions immediately while retaining cases, and hide or restore public discussion comments (`GET`/`PATCH /api/admin/comments`). | `admin_router.py:69-138`, `Governance.jsx` |
| **FR-17** | **Safe Startup & Additive Migrations** | Startup lifespan safely migrates any legacy `civictrack.db` file to `campusvoice.db` (refusing to overwrite if both exist), creates missing tables, and upgrades legacy v0 (`user_version = 0`) and v1 (`user_version = 1`) databases in place to `user_version = 2` without deleting historical rows, refusing downgrade if `user_version > 2`. Demo seeding (`--demo`) is strictly opt-in and skips populated databases. | `initialize.py`, `seed.py`, `main.py:13-16` |

---

## 3. Non-Functional Requirements Specification

| Req. ID | Quality Attribute | Requirement Statement | Concrete Implementation |
| :--- | :--- | :--- | :--- |
| **NFR-1** | **Authentication & Session Security** | Passwords must be adaptively salted/hashed; browser sessions must resist XSS token theft and CSRF mutations. | `passlib[bcrypt]` cost 12 (`bcrypt 4.0.1`), 10–72 byte check; HS256 JWT (120 min, `iss="CampusVoice"`, `ver=session_version`) in `HttpOnly; SameSite=Strict; path=/api` cookie; `X-CampusVoice-Request: 1` header required on cookie mutations (`auth.py`). |
| **NFR-2** | **Privacy & Non-Disclosure** | Unauthorized users must not detect whether restricted/withdrawn cases, attachments, or others' notifications exist. | Uniform `404` responses on unauthorized restricted/withdrawn detail, attachment, discussion, edit, withdraw, and notification routes; exclusion from search, votes, duplicates, and analytics; no `StaticFiles` upload mount. |
| **NFR-3** | **Data Integrity & Concurrency** | Foreign keys, vote uniqueness, domain bounds, and simultaneous mutations must remain consistent across concurrency and restarts. | `PRAGMA foreign_keys=ON` per connection; composite vote PK + `CHECK (value IN (-1, 1))`; `CHECK` constraints on `categories`, `study_profiles`, `community_comments`; `BEGIN IMMEDIATE` write locks (`lock_writes`) + `require_unchanged_session`; attachment write/unlink rollback. |
| **NFR-4** | **Validation & Error Hygiene** | Inputs must be strictly typed and bounded without leaking secrets or SQL parameters in error payloads. | Pydantic v2 `extra="forbid"`, `StrictBool`, scrubbed `422` `RequestValidationError` handler (`main.py:48-52`), SQLAlchemy `hide_parameters=True`, `Content-Length` ceiling (`main.py:34-39`), PNG/JPEG magic-byte + MIME verification. |
| **NFR-5** | **Usability & Accessibility** | Interface must support keyboard navigation, focus restoration, landmarks, chart data alternatives, and contrast compliance. | Skip link (`#main-content`), semantic landmarks, native `<dialog>` modals, `44 px` min touch targets, `prefers-reduced-motion`, `<details>` HTML data tables paired with every Recharts chart, and 9 verified WCAG contrast pairs (`≥ 4.5:1` text, `≥ 3:1` controls). |
| **NFR-6** | **Responsiveness** | All public and role-specific views must render cleanly without horizontal overflow from `360 px` to `1920 px`. | Fluid CSS Grid/Flexbox (`index.css`), breakpoints at `1240/1024/900/768/480/380 px`, collapsible sidebar switching to native mobile drawer `< 1024 px`, keyboard-scrollable `.table-scroll` wrappers (`112` viewport checks/browser). |
| **NFR-7** | **Performance & Bundle Efficiency** | Analytics charting code must not bloat public/student page loads, and Wilson sorting must execute in SQL prior to pagination. | `React.lazy(() => import("./pages/Dashboard"))` splits Recharts into a `400.92 kB` lazy chunk (`376.75 kB` initial JS); deterministic `wilson_score` SQLite UDF executes inside `ORDER BY` before `LIMIT/OFFSET`; duplicate search bounded to 50 rows. |
| **NFR-8** | **Maintainability & Reproducibility** | Codebase must stay modular, lint-clean, offline-friendly, and launchable with a single supervised command. | Layered FastAPI routers/schemas/scoring/utils; shared React UI components (`UI.jsx`, `Badge.jsx`); offline system font stack; `0` Oxlint warnings/errors across `34` files; supervised `start.py` launcher. |

---

## 4. Feature Completion Matrix

| Feature Area | Verification State | Evidence Summary |
| :--- | :--- | :--- |
| Registration, login, session restoration & cookie/JWT guards | **Verified locally** | `test_a`, `test_input_validation_cookie_cors_and_database_constraints`, `browser-smoke.mjs` Scenario A. |
| SWSC grievance intake, `SWSC-YYMM-...` reference & auto-routing | **Verified locally** | `test_a` (including Uvicorn restart persistence), `browser-smoke.mjs` Scenario A. |
| Same-name student isolation & account-scoped My Complaints | **Verified locally** | `test_a`, `test_migration.py`, `browser-smoke.mjs`. |
| Account voting (`+1`/`-1`, switch, remove, concurrency & restart) | **Verified locally** | `test_b` (incl. 3-thread concurrent PUT & restart), `browser-smoke.mjs` Scenario B, `ui-redesign.mjs` inline rail. |
| SQL Wilson ranking, pagination & deterministic tie-breaking | **Verified locally** | `test_b`, `evaluate_algorithms.py` (`10/10`), `browser-smoke.mjs` page-2 sort. |
| Staff queue, strict lifecycle transitions, official replies & notifications | **Verified locally** | `test_c`, `browser-smoke.mjs` Scenario C. |
| Admin department/staff CRUD, open-case reassignment & scoped analytics | **Verified locally** | `test_d`, `browser-smoke.mjs` Scenario D. |
| Restricted visibility, `404` concealment, private PNG/JPEG attachments & `Student Welfare` enforcement | **Verified locally** | `test_e`, `browser-smoke.mjs` Scenario E. |
| Vote-isolated priority floors (`84/100`) & advisory duplicate detection (`0.68`) | **Verified locally** | `test_f`, `evaluate_algorithms.py` (`18/18` priority, `F1=0.667` duplicate), `browser-smoke.mjs` Scenario F. |
| Pending owner edit (0-vote guard) & withdrawal preserving history | **Verified locally** | `test_pending_owner_edit_and_withdraw`. |
| Optional private study profile (`BCA`/`BBM`/`BBS`/`BSW`/`Other`) | **Verified locally** | `test_study_profile_and_student_access_lifecycle`, `governance-smoke.mjs` (cross-session Chrome & Edge). |
| Public student discussion, anonymous owner protection & comment moderation | **Verified locally** | `test_public_discussion_and_moderation`, `governance-smoke.mjs`. |
| Student suspension/reinstatement & instant `session_version` revocation | **Verified locally** | `test_study_profile_and_student_access_lifecycle`, `governance-smoke.mjs`. |
| Additive SQLite migrations (`v0 → v2`, `v1 → v2` & legacy DB file migration/conflict guard) | **Verified locally** | `test_migration.py` (3/3 tests passing). |
| Responsive UI redesign (`360–1920 px`), accessible chart tables & 9 contrast pairs | **Verified locally** | `ui-redesign.mjs` (112 checks/browser in Chrome & Edge). |
| Supervised Windows launcher (`start.bat --demo`) & Bash syntax (`start.sh`) | **Verified locally** | Executed with existing local dependencies; `bash -n start.sh` exit `0`. |
| Clean registry install, package security audits & Docker Compose runtime | **Unverified / Open** | Registry access blocked during build; Docker unavailable locally (see [10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md](10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md)). |

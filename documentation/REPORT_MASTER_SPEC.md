# CampusVoice – SWSC: Academic Project Report Master Specification

> **Document Purpose:** This self-contained technical specification serves as the authoritative, code-verified source of truth for authoring the formal academic project report for **CampusVoice – SWSC: Intelligent Student Grievance Management and Community Voting System for Southwestern State College**. Every database schema, API contract, algorithm formula, dependency version, security boundary, benchmark score, screenshot reference, and verification result in this document has been directly verified against the repository source code (`backend/`, `frontend/`, `start.py`, `docker-compose.yml`, `NOTICE.md`, `FINAL_PROJECT_COMPLETION_REPORT.md`, and `documentation/`). Where earlier documentation conflicted with the live codebase, the source code takes precedence and the discrepancy is explicitly logged in [Section 10.5](#105-code-vs-documentation-discrepancies-ledger).

---

## 1. Report Metadata & Suggested Chapter Outline

### 1.1 Title Page Metadata Placeholders

Complete all `[TO BE FILLED]` fields prior to final academic submission:

| Metadata Field | Value |
| :--- | :--- |
| **Project Title** | CampusVoice – SWSC: Intelligent Student Grievance Management and Community Voting System for Southwestern State College |
| **Institution** | Southwestern State College (SWSC), Basundhara, Kathmandu, Nepal |
| **Affiliated University** | `[TO BE FILLED]` |
| **Faculty / Department** | `[TO BE FILLED]` |
| **Degree / Programme** | `[TO BE FILLED]` (e.g., BCA / BSc. CSIT / BBM) |
| **Student Author(s) & Roll Number(s)** | `[TO BE FILLED]` — Name(s), University Registration No.(s), Symbol / Roll No.(s) |
| **Project Supervisor** | `[TO BE FILLED]` — Name, Designation, Department |
| **Internal / External Examiner(s)** | `[TO BE FILLED]` |
| **Academic Year / Semester** | `[TO BE FILLED]` |
| **Submission Date** | `[TO BE FILLED]` |
| **Repository Reference** | Local workspace: `CampusVoice` (adapted from `https://github.com/anmolugale13/CivicTrack`) |
| **System Classification** | Local Academic Prototype (Synthetic Demonstration Data; Not Certified for Institutional Production) |

### 1.2 Suggested Formal Academic Report Table of Contents

The table below maps standard academic project report chapters directly to the source-of-truth sections of this specification:

| Recommended Report Chapter | Suggested Subsections | Primary Source Section(s) in This Spec |
| :--- | :--- | :--- |
| **Front Matter** | Title Page, Certificate of Approval, Acknowledgement, Attribution & AI-Assistance Declaration, Abstract, List of Figures, List of Tables, List of Abbreviations | Section 1.1, Section 2.1, Section 2.4, Section 7.3, Section 11.1 |
| **Chapter 1: Introduction** | 1.1 Background, 1.2 Problem Statement, 1.3 Objectives, 1.4 Scope & Boundaries, 1.5 Prototype Positioning & Provenance | Section 2.1 – Section 2.4 |
| **Chapter 2: Literature Review / Background Study** | 2.1 Campus Grievance Workflows, 2.2 CivicTrack Baseline Analysis, 2.3 Priority Scoring, Text Similarity & Wilson Interval Foundations | Section 2.4, Section 6.1 – Section 6.3 |
| **Chapter 3: System Analysis & Requirements Specification** | 3.1 Stakeholder & Actor Analysis, 3.2 Role Permission Matrix, 3.3 Functional Requirements, 3.4 Non-Functional Requirements | Section 3.1 – Section 3.3 |
| **Chapter 4: System Architecture & Design** | 4.1 Client-Server Architecture, 4.2 Technology Stack & Justification, 4.3 System, Use-Case, Lifecycle & Guard Diagrams, 4.4 Database Design & ER Model, 4.5 Concurrency & Migration Strategy | Section 4.1 – Section 4.3, Section 5.1 – Section 5.4 |
| **Chapter 5: Intelligent Algorithms & Methodology** | 5.1 Weighted Priority Scoring, 5.2 Duplicate Complaint Detection, 5.3 Wilson Score Community Ranking, 5.4 Synthetic Benchmark Methodology & Results | Section 6.1 – Section 6.5 |
| **Chapter 6: System Implementation** | 6.1 Backend Module Architecture & REST API, 6.2 Frontend SPA Architecture & Design System, 6.3 Key User Interface Walkthrough | Section 7.1 – Section 7.3 |
| **Chapter 7: Security, Privacy & Governance** | 7.1 Authentication & Session Hardening, 7.2 RBAC, Anonymity & Restricted Isolation, 7.3 Attachment Safety & HTTP Hygiene, 7.4 Governance & Moderation | Section 8.1 – Section 8.6 |
| **Chapter 8: Testing, Verification & Results** | 8.1 Backend Integration & Migration Testing, 8.2 Algorithm Evaluation Results, 8.3 Frontend Static Analysis & Build Verification, 8.4 Playwright E2E, Responsive & Governance Suites | Section 6.4, Section 9.1 – Section 9.3 |
| **Chapter 9: Deployment, Limitations & Future Work** | 9.1 Local Launcher & Docker Deployment, 9.2 Known Prototype Limitations & Dependency Advisories, 9.3 Future Institutional Enhancements | Section 10.1 – Section 10.4 |
| **Chapter 10: Conclusion & References** | 10.1 Summary of Achievements, 10.2 Attribution & Licensing Statement, 10.3 References & Technical Standards | Section 2.4, Section 11.1 – Section 11.2 |

---

## 2. Executive Summary, Problem Statement & Scope

### 2.1 Abstract-Ready Executive Summary

**CampusVoice – SWSC** is a full-stack web application designed to digitize, structure, and govern student grievance management and community issue prioritization for **Southwestern State College (SWSC)**. Built with a **React 19** single-page application (SPA) frontend and a **Python 3.12 / FastAPI / SQLAlchemy / SQLite** backend, the platform replaces fragmented, informal campus reporting channels with an accountable, reference-tracked workflow.

Authenticated students (`citizen` role) submit campus grievances across six SWSC-specific categories that automatically route to corresponding college offices, assign a unique tracking reference (`SWSC-YYMM-XXXXXXXXXXXX`), support optional PNG/JPEG image attachments (up to 5 MiB), and separate public-name redaction (`is_anonymous`) from strict case confidentiality (`is_restricted`). Open public grievances support community engagement through one-vote-per-account upvoting/downvoting ranked by the **95% Wilson score lower bound** and moderated public student discussions. Department officers (`staff` role) process prioritized queues through a server-enforced resolution lifecycle (`pending → acknowledged → in_progress → resolved`, or `rejected`), issuing official timeline updates that generate in-app student notifications. Restricted complaints—automatically enforced for `Student Welfare`—route exclusively to **Student Support** (`handles_restricted = True`) and administrators, remaining concealed (`HTTP 404`) from unauthorized users, search, voting, duplicate detection, and analytics. Administrators (`admin` role) oversee college-wide public analytics, department/staff directory management, open-case reassignment, student account suspension/reinstatement with instant session revocation (`session_version`), and community comment moderation.

Operational triage is assisted by three deterministic, reproducible algorithms: (1) **Weighted Priority Scoring** with word-boundary urgency tiers, safety floors, and strict isolation from community votes (`18/18` exact matches on synthetic fixtures); (2) **Duplicate Complaint Detection** using `difflib.SequenceMatcher` over up to 50 recent open public same-category cases at threshold `0.68` (`Precision = 0.714`, `Recall = 0.625`, `F1 = 0.667` across 16 labeled synthetic pairs); and (3) **Wilson Score Community Ranking** registered directly as a deterministic SQLite user-defined function (`10/10` distributions within `0.00001` of reference values). The prototype is verified through 12 live-HTTP and SQLite migration `unittest` cases, static linting (`0` warnings/errors), Vite production builds, and Playwright end-to-end suites spanning functional workflows, responsive viewports (`360 px`–`1920 px`), and governance controls.

### 2.2 Problem Statement & Specific Project Objectives

#### Real-World Campus Grievance Problems Addressed
1. **Loss of Ownership Across Informal Channels:** Grievances reported via ad-hoc emails, paper notes, or verbal conversations frequently lack a tracking identifier, clear departmental responsibility, or auditable resolution timeline.
2. **Conflation of Anonymity and Confidentiality:** Standard suggestion boxes often either expose a student's identity when they seek privacy or sever ownership entirely so the student cannot receive status updates, edit mistakes, or track outcomes. Conversely, sensitive welfare concerns require complete exclusion from public feeds rather than mere name hiding.
3. **Lack of Objective Operational Triage:** Chronological or purely popularity-driven queues risk burying urgent safety hazards (e.g., an exposed live wire or gas leak) beneath high-volume minor inconveniences or hostile downvotes.
4. **Unfair Popularity Sorting & Duplicate Noise:** Simple upvote totals or raw positive ratios distort community support on small vote counts (e.g., 1/1 = 100% outranking 90/10 = 90%), while unflagged duplicate filings fragment staff effort across identical facility faults.
5. **Weak Accountability & Governance:** Without enforced status transitions, role-scoped queues, SLA visibility, and moderation/access controls, staff actions lack procedural consistency and public discussion boards risk abuse.

#### Specific Project Objectives
1. **Deliver an Accountable SWSC Grievance Lifecycle:** Provide authenticated student intake with unique tracking references, automatic category-to-department routing, guarded pending edit/withdraw actions, strict server-enforced status transitions, official staff responses, and in-app student notifications.
2. **Enforce Privacy-by-Design Separation:** Implement orthogonal `is_anonymous` (display redaction while retaining account ownership) and `is_restricted` (exclusive Student Support/administrator handling with `404` non-disclosure and exclusion from public surfaces, analytics, and duplicate search) controls alongside private, signature-verified attachment downloads.
3. **Implement Deterministic Decision-Support Algorithms:** Separate operational urgency (vote-isolated Weighted Priority Scoring + SLA targets) from community endorsement (account-keyed up/down voting ranked by SQL-level Wilson Score), supplemented by non-destructive duplicate detection (`SequenceMatcher`).
4. **Provide Role-Scoped Operations & Governance:** Build department-scoped staff dashboards, college-wide administrator analytics with accessible data tables, relational department/staff directory management, student account suspension with immediate session invalidation, and community comment moderation.
5. **Ensure Reproducible Verification & Safe Persistence:** Maintain relational integrity (`PRAGMA foreign_keys=ON`), serialized SQLite writes (`BEGIN IMMEDIATE`), additive schema migrations (`PRAGMA user_version` `0 → 1 → 2`), non-destructive startup with opt-in synthetic seeding, and automated API, algorithm, and browser verification suites.

### 2.3 Scope Boundaries & Academic Prototype Positioning

| Dimension | In Scope (Implemented & Verified) | Out of Scope (Explicitly Deferred) |
| :--- | :--- | :--- |
| **Domain & Users** | SWSC 6-category campus taxonomy; 5 operational personas (Visitor, Student/`citizen`, Department Staff, Student Support Staff, Administrator); optional private student study profile (`BCA`, `BBM`, `BBS`, `BSW`, `Other`). | Live institutional SSO / LDAP / college enrollment verification; multi-campus tenancy; self-service password reset / email verification; MFA. |
| **Grievance Intake & Handling** | Authenticated intake, PNG/JPEG attachments (`≤ 5 MiB`), automatic routing, `is_anonymous` & `is_restricted`, guarded pending edit/withdraw, strict lifecycle transitions, official timeline responses, in-app notifications, admin reassignment. | Automated case merging; email/SMS/push notifications; automated SLA escalation triggers; multi-file or PDF/video attachments; GPS map intake (legacy `latitude`/`longitude` columns retained only for migration). |
| **Community Engagement** | Public search/filter/sort/pagination, account-based up/down voting (`+1`/`-1`/switch/remove, self-vote blocked), Wilson score ranking, public student discussion with default anonymity and admin hide/restore moderation. | Threaded/nested comment replies; student-side comment editing/deletion; automated profanity filtering; community flagging/reporting of comments. |
| **Intelligence & Analytics** | Rule-based weighted priority scoring, character-level `SequenceMatcher` duplicate suggestions, 95% Wilson lower bound, 14-day UTC filed/resolved trends, category/priority/status/department breakdowns, mean resolution hours, open SLA breach counts. | Trained machine learning / NLP classifiers or LLM embeddings; multilingual/Nepali text matching; sentiment analysis; predictive SLA forecasting; CSV/PDF report exports. |
| **Operations & Security** | Local loopback launcher (`start.py` / `start.bat` / `start.sh`), optional Docker Compose files, bcrypt cost-12 hashing, HS256 JWT + `HttpOnly; SameSite=Strict` cookies, CSRF header guard, `session_version` revocation, SQLite additive migrations. | HTTPS/TLS termination; distributed rate limiting; application-level DB/file encryption; antivirus/malware scanning or EXIF stripping; immutable security audit log; formal WCAG 2.2 / screen-reader audit; production dependency remediation. |

> **Academic Prototype Positioning:** CampusVoice – SWSC is explicitly designed, labeled throughout the UI (`Academic prototype`), and verified as a **local academic demonstration prototype** running on loopback (`127.0.0.1`) with synthetic accounts and fictional cases. It must not be deployed with real student records until the production readiness items in [Section 10.3](#103-known-prototype-limitations--security-advisories) are resolved.

### 2.4 Provenance & Attribution: Upstream CivicTrack vs. Original SWSC Contributions

Per [NOTICE.md](../NOTICE.md) and [documentation/ORIGINAL_CONTRIBUTIONS.md](ORIGINAL_CONTRIBUTIONS.md), CampusVoice – SWSC is adapted from **CivicTrack**, a municipal public-issue management hackathon project maintained at `anmolugale13/CivicTrack` (earliest visible commit `b2c7d80bae6b2a42d01e9daaffb601dd09171ee3`, author recorded as **Anmol**; baseline tip `08805b9`). While the upstream `README` states the **MIT License**, the inspected upstream tree contains **no standalone `LICENSE` or copyright/permission notice file**; this attribution notice must be preserved in the academic report and full upstream licensing confirmed before wider redistribution. Additionally, finalization of the CampusVoice adaptation (code, testing, and documentation) was **AI-assisted** and must be disclosed in accordance with SWSC academic integrity guidelines.

| Functional Area | Inherited Upstream CivicTrack Baseline (`b2c7d80` – `08805b9`) | Original CampusVoice – SWSC Adaptation & Additions |
| :--- | :--- | :--- |
| **Domain, Taxonomy & UI** | Municipal civic issue portal (`CivicTrack`), municipal categories/departments, basic React + Tailwind layout, 10 routes including wildcard, 12 API operations. | Full SWSC institutional identity, 6 SWSC campus categories & 6 offices, complete accessible UI redesign (`index.css`, role-specific workspace shell with collapsible sidebar & native mobile drawer, institutional hero & bespoke `campus-community.webp`), 12 pages, 37 API endpoints. |
| **Database & Migrations** | 5 relational tables (`users`, `categories`, `complaints`, `complaint_updates`, `upvotes`), string-based department names, no `PRAGMA foreign_keys=ON`, destructive seed-on-startup risk. | 10 normalized tables adding `departments`, `votes`, `notifications`, `study_profiles`, and `community_comments`; integer department FKs; composite vote PK & `CHECK` constraints; `PRAGMA foreign_keys=ON`; `BEGIN IMMEDIATE` write locking; additive idempotent migrations (`PRAGMA user_version` `0 → 1 → 2`) preserving legacy CivicTrack rows; safe opt-in `--demo` / `--admin` CLI seeding. |
| **Workflows & Access Control** | Public complaint intake, name-based "My Reports", coarse shared staff/admin status editing without department isolation, public timeline notes. | Authenticated student ownership (`reporter_id`), department-FK queue scoping, strict transition state machine (`NEXT_STATUSES`), official timeline responses isolated from public views, owner-only in-app notifications, guarded pending edit (0 votes) & withdraw, admin department/staff CRUD, privacy-compatible open-case reassignment. |
| **Privacy & Attachments** | Inconsistent anonymous display; public FastAPI `StaticFiles` upload mount with unchecked file types; no restricted case tier. | Uniform `is_anonymous` redaction across all views; orthogonal `is_restricted` confidentiality tier (auto-enforced for `Student Welfare`, routed to `Student Support`, `404` non-disclosure, excluded from search/votes/duplicates/analytics); private non-mounted `uploads/` with `Content-Length` ceiling, 5 MiB cap, PNG/JPEG magic-byte + MIME verification, UUID hex filenames, and owner/handler-only `application/octet-stream` downloads. |
| **Voting, Discussion & Governance** | One-way IP-fingerprint upvoting (`upvotes` table) and raw count sorting; no student discussions or moderation. | Account-backed up/down voting (`votes` table, `+1`/`-1`, switch/remove, self-vote prevention, batch `/vote-state`), SQL-level Wilson Score ranking & pagination, public student discussion (anonymous by default; anonymous case owners protected), optional private `study_profiles`, admin student access suspension/reinstatement (`session_version` instant token revocation), and comment hide/restore moderation. |
| **Intelligent Algorithms** | Category weights with substring urgency matching and capped upvote bonus in priority; `SequenceMatcher` over 50 same-category reports (threshold `0.55`). | SWSC category weights, whole-word regex urgency tiers with safety floors (`80`/`60`), strict **vote isolation** from operational priority; normalized symmetric `SequenceMatcher(..., autojunk=False)` at precision-tuned threshold `0.68` with restricted exclusion and deterministic tie-breaking; deterministic SQLite `wilson_score` UDF; reproducible benchmark suite (`evaluate_algorithms.py` + `fixtures.json`). |
| **Security & Verification** | Source-baked JWT secret; `localStorage` token storage; static syntax checks only. | Environment-configured or random 48-byte HS256 JWT secret, 2-hour expiry, `HttpOnly; SameSite=Strict` cookie + `X-CampusVoice-Request: 1` CSRF guard, bcrypt cost-12 (10–72 UTF-8 byte validation), blocked legacy CivicTrack demo credentials, explicit CORS allowlist, security headers, scrubbed `422` errors, 12 live-HTTP/migration `unittest` tests, and 3 Playwright E2E suites. |

---

## 3. System Analysis & Requirements Specification

### 3.1 Actor / Role Permission Matrix

Internal role values in `models.RoleEnum` are `citizen` (Student), `staff` (Department Staff / Student Support), and `admin` (Administrator). **Student Support** is not a separate enum value; it is a `staff` user assigned to a `Department` row whose `handles_restricted` flag is `True` (seeded as `Student Support`).

| Capability / Action | Public / Guest (Unauthenticated) | Student (`citizen`) | Department Staff (`staff`, `handles_restricted = False`) | Student Support (`staff`, `handles_restricted = True`) | Administrator (`admin`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Browse/search/filter/sort public non-withdrawn complaints (`GET /api/complaints`) | Yes | Yes | Yes | Yes | Yes |
| View public aggregate counters & active public departments (`GET /api/analytics/public`) | Yes | Yes | Yes | Yes | Yes |
| View category catalog (`GET /api/complaints/categories`) | Yes | Yes | Yes | Yes | Yes |
| Read published public discussion comments (`GET /api/complaints/{id}/discussion`) | Yes | Yes | Yes | Yes | Yes |
| Self-register student account (`POST /api/auth/register`) | Yes | — | — | — | — |
| Manage own optional private study profile (`PUT /api/auth/study-profile`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Submit new grievance (`POST /api/complaints`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| View own submitted cases incl. restricted & withdrawn (`GET /api/complaints/mine`) | No (`401`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Edit own pending complaint when `upvotes == 0 && downvotes == 0` (`PATCH /api/complaints/{id}`) | No (`401`) | Owner only (`404` other / `409` ineligible) | No (`403`) | No (`403`) | No (`403`) |
| Withdraw own pending complaint (`DELETE /api/complaints/{id}`) | No (`401`) | Owner only (`404` other / `409` non-pending) | No (`403`) | No (`403`) | No (`403`) |
| Vote (`+1`/`-1`/switch/remove) on open public complaints of other users (`PUT`/`DELETE .../vote`) | No (`401`) | Yes (non-owner, open, public) | No (`403`) | No (`403`) | No (`403`) |
| Post public discussion comment on open public cases (`POST .../discussion`) | No (`401`) | Yes (active session) | No (`403`) | No (`403`) | No (`403`) |
| View & mark own in-app notifications read (`GET`/`PATCH /api/notifications`) | No (`401`) | Owner only (`404` other) | No (`403`) | No (`403`) | No (`403`) |
| View restricted or withdrawn complaint detail (`GET /api/complaints/{id}`) | No (`404`) | Owner only (`404` others) | No (`404`) | Assigned dept only (`404` others) | Yes (all) |
| View official case timeline & duplicate suggestion on `GET /api/complaints/{id}` | No (empty/null) | Owner only | Assigned non-restricted only | Assigned cases (incl. restricted) | Yes (all) |
| Download complaint attachment (`GET /api/complaints/{id}/attachment`) | No (`401`) | Owner only (`404` others) | Assigned non-restricted (`404` others) | Assigned cases (`404` others) | Yes (all) |
| View authorized operational case queue (`GET /api/complaints/queue`) | No (`401`) | No (`403`) | Assigned dept, non-restricted | Assigned dept, public + restricted | College-wide (all cases) |
| Advance lifecycle status & add official response (`PATCH .../status`, `POST .../comment`) | No (`401`) | No (`403`) | Assigned dept, non-restricted (`403`/`404` others) | Assigned dept (`403`/`404` others) | Yes (all open valid transitions) |
| View operational public analytics (`GET /api/analytics`) | No (`401`) | No (`403`) | Scoped to own dept (public only) | Scoped to own dept (public only) | College-wide (public only) |
| Reassign open complaint to privacy-compatible dept (`PATCH .../assignment`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes (`409` if closed/privacy mismatch) |
| Create/rename departments; list/create/reassign staff (`/api/admin/departments`, `/staff`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |
| Search student directory & suspend/reinstate student access (`/api/admin/students`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |
| View moderation queue & hide/restore public comments (`/api/admin/comments`) | No (`401`) | No (`403`) | No (`403`) | No (`403`) | Yes |

### 3.2 Functional Requirements Specification

| Req. ID | Functional Area | Detailed Specification | Code Verification Anchor |
| :--- | :--- | :--- | :--- |
| **FR-1** | **Student Registration & Authentication** | The system shall allow guests to register student accounts (`citizen` role enforced server-side; extra fields like `role` rejected via `extra="forbid"`) with name (`2–100` chars), case-insensitive unique email, bcrypt-compatible password (`10–72` UTF-8 bytes, no NUL byte), and optional `study_profile`. Login shall verify active status, reject known legacy CivicTrack default credentials, and issue both a 2-hour HS256 bearer token and an `HttpOnly; SameSite=Strict` cookie. | `auth_router.py`, `auth.py`, `schemas.py` |
| **FR-2** | **Optional Private Study Profile** | Signed-in students shall be able to create, update, or clear optional academic metadata (`programme` in `BCA`/`BBM`/`BBS`/`BSW`/`Other`, `semester` `1–8`, `academic_year` `1–4`). Study profiles shall be visible only to the owning student via `/api/auth/me` and omitted from public views and administrator student directories. | `auth_router.py:51-69`, `models.py:82-92`, `StudyProfile.jsx` |
| **FR-3** | **Structured Grievance Submission & Reference Generation** | Authenticated students shall submit grievances via `multipart/form-data` or URL-encoded form with `title` (`5–160` chars), `description` (`15–2000` chars), `category_id`, optional `location_text` (`≤ 180` chars), `is_anonymous`, `is_restricted`, and optional PNG/JPEG `image` (`≤ 5 MiB`). Each case shall receive a unique reference `SWSC-YYMM-XXXXXXXXXXXX` and an initial `pending` timeline entry atomically. | `complaints_router.py:145-207`, `utils.py:12-13`, `Submit.jsx` |
| **FR-4** | **Automatic Category-to-Department Routing** | Public grievances shall automatically route to the `Department` linked via `categories.department_id`. Any complaint marked `is_restricted = True`—or filed under a category whose default department has `handles_restricted = True` (`Student Welfare`)—shall automatically enforce `is_restricted = True` and route to the designated restricted-handling department (`Student Support`). | `complaints_router.py:174-183`, `initialize.py:7-15` |
| **FR-5** | **Orthogonal Anonymity vs. Confidentiality** | `is_anonymous` shall redact `reporter_name` (`None`) on all API responses while retaining `reporter_id` internally for ownership, editing, withdrawal, and notifications. `is_restricted` shall limit full access and attachment downloads to the owner, assigned restricted-department staff, and administrators, returning `404` to all other callers and excluding the case from public feeds, search, voting, duplicate matching, public discussion, and analytics. | `complaints_router.py:45-122`, `utils.py:16-18` |
| **FR-6** | **Guarded Owner Edit & Withdrawal** | A student owner shall be permitted to edit (`PATCH /api/complaints/{id}`) `title`, `description`, and `location_text` only while the complaint is `pending` and has zero current upvotes and zero current downvotes; editing shall recompute priority and duplicate suggestions and append a timeline entry. A student owner shall be permitted to withdraw (`DELETE /api/complaints/{id}`) any `pending` complaint, transitioning its status to `withdrawn`, removing it from public feeds/analytics while preserving it in personal history. | `complaints_router.py:383-417`, `ReportDetail.jsx:107-136` |
| **FR-7** | **Public Feed Search, Filter, Sort & Pagination** | Visitors and signed-in users shall browse public non-withdrawn complaints with server-side keyword search (case-insensitive substring match on `title`, `description`, `reference_code`), filters (`status`, `category_id`, `priority`, `department`), sorting (`priority`, `community` via SQL Wilson score, `newest`, `oldest`, `upvotes`), and 1-based pagination (`page_size` `1–100`, UI default `9`). Filter state shall synchronize with browser URL query parameters. | `complaints_router.py:235-268`, `Reports.jsx` |
| **FR-8** | **Account-Backed Community Voting** | Signed-in students shall cast an upvote (`+1`), downvote (`-1`), switch direction, or remove their vote on open public complaints authored by other accounts. Self-voting, voting by staff/admins, voting on closed/restricted/withdrawn cases, and duplicate votes per `(complaint_id, voter_id)` shall be rejected. Batch vote eligibility and current vote states shall be queryable via `GET /api/complaints/vote-state` (1–12 IDs). | `complaints_router.py:94-96, 304-319, 420-448`, `models.py:162-167` |
| **FR-9** | **Public Student Discussion** | Any visitor may read published (non-hidden) discussion comments on public, non-withdrawn complaints (20 per page, newest first). Active students may post comments (`1–1500` chars) on open public complaints; `is_anonymous` defaults to `True`. If an anonymous complaint's owner comments, their display name shall always be forced to `"Anonymous student"` regardless of the `is_anonymous` flag. Closed cases become read-only (`409`); restricted/withdrawn cases return `404`. | `complaints_router.py:328-361`, `CommunityDiscussion.jsx` |
| **FR-10** | **Weighted Priority Scoring & SLA Breach Tracking** | Upon submission and eligible edits, the backend shall compute `priority_score` (`0–100`) and `priority` (`low`/`medium`/`high`/`critical`) from category base weight and strongest urgency keyword tier with safety floors, strictly isolated from community votes. Open complaints exceeding their priority SLA target (`24h`/`72h`/`168h`/`336h`) shall be flagged `is_overdue = True` and counted in `sla_breaches`. | `scoring.py:5-25`, `utils.py:33-41` |
| **FR-11** | **Advisory Duplicate Complaint Detection** | Upon public submission and eligible public edits, the backend shall compare normalized `title + description` against up to 50 recent open public complaints in the same category (excluding self) using `SequenceMatcher` and record `possible_duplicate_of` and `duplicate_similarity` (percentage rounded to 1 decimal) when similarity `≥ 0.68`. Duplicates shall never auto-merge and are shown only to authorized viewers (owner/handler). | `scoring.py:28-36`, `utils.py:21-30`, `complaints_router.py:105-110` |
| **FR-12** | **Department Queue & Enforced Case Lifecycle** | Department staff shall view an authorized queue (`GET /api/complaints/queue`) scoped strictly to their assigned `department_id` (and excluding restricted cases unless `handles_restricted = True`), sortable by `priority` or `activity` (`updated_at DESC`). Assigned handlers and administrators shall advance status strictly along `NEXT_STATUSES` (`pending → acknowledged/rejected`, `acknowledged → in_progress/rejected`, `in_progress → resolved/rejected`), setting `resolved_at` upon resolution, and post official responses on open cases. | `complaints_router.py:20-24, 284-301, 451-489` |
| **FR-13** | **In-App Student Notifications** | Status changes, official staff responses, and administrator reassignments shall transactionally insert a `Notification` row for `complaint.reporter_id`. Students shall list their own notifications (newest first, 20 per page) and mark individual owned notifications as read (`read_at` timestamp). | `complaints_router.py:125-128`, `notifications_router.py`, `MyReports.jsx:122-141` |
| **FR-14** | **Scoped & College-Wide Operational Analytics** | `GET /api/analytics` shall compute public-only metrics—totals, status/priority/category/department distributions, 14-day UTC filed vs. resolved series, overall and per-department mean resolution hours, and open SLA breach counts—scoped to the staff member's assigned department or college-wide for administrators. Restricted and withdrawn cases shall never enter analytics. | `analytics_router.py`, `Dashboard.jsx` |
| **FR-15** | **Department, Staff & Assignment Administration** | Administrators shall create and rename departments (with SQLite `NOCASE` uniqueness preserving stable integer IDs), list and provision `staff` accounts linked to a department, update staff department assignments, and reassign open complaints to another department whose `handles_restricted` flag matches `complaint.is_restricted`. | `admin_router.py:14-66`, `complaints_router.py:491-506`, `Administration.jsx` |
| **FR-16** | **Student Access Governance & Comment Moderation** | Administrators shall search the paginated student directory (`GET /api/admin/students`, omitting `study_profile` and `session_version`), suspend or reinstate student accounts (`PATCH /api/admin/students/{id}/access`)—incrementing `session_version` on state change to immediately revoke all active sessions while preserving case history—and hide or restore public discussion comments (`GET`/`PATCH /api/admin/comments`), recording `hidden_at`, `moderated_at`, and `moderator_id`. | `admin_router.py:69-138`, `Governance.jsx` |
| **FR-17** | **Safe Startup & Additive Schema Migration** | On startup (`FastAPI` lifespan), the backend shall create missing tables and upgrade legacy CivicTrack (`user_version = 0`) and CampusVoice v1 (`user_version = 1`) SQLite databases in place to `user_version = 2` without deleting historical rows or archived IP upvotes, refusing downgrade if `user_version > 2`. Synthetic demo seeding (`--demo`) shall remain explicit and skip populated databases. | `initialize.py`, `seed.py`, `main.py:13-16` |

### 3.3 Non-Functional Requirements Specification

| Req. ID | Quality Attribute | Requirement Statement | Concrete Codebase Implementation |
| :--- | :--- | :--- | :--- |
| **NFR-1** | **Authentication & Session Security** | Passwords shall be salted and adaptively hashed; browser sessions shall resist XSS token theft and CSRF on state-changing requests. | `passlib[bcrypt]` cost 12 (`bcrypt 4.0.1`), 10–72 UTF-8 byte validation; HS256 JWT (120 min expiry, `iss="CampusVoice"`, `ver=session_version`) in `HttpOnly; SameSite=Strict; path=/api` cookie; mandatory `X-CampusVoice-Request: 1` header on cookie mutations (`auth.py:64-66`). |
| **NFR-2** | **Privacy & Non-Disclosure** | Unauthorized users shall not be able to infer the existence of restricted or withdrawn complaints, attachments, or other students' notifications. | Unified `HTTP 404` responses on unauthorized restricted/withdrawn detail, attachment, discussion, edit, withdraw, and notification endpoints; restricted exclusion from search, voting, duplicate detection, and analytics; no static file mount (`complaints_router.py`, `notifications_router.py`). |
| **NFR-3** | **Data Integrity & Concurrency** | Relational references, vote uniqueness, domain enums, and concurrent writes shall remain consistent under simultaneous client requests and process restarts. | `PRAGMA foreign_keys=ON` per SQLite connection (`database.py:19`); composite PK `(complaint_id, voter_id)` + `CHECK (value IN (-1, 1))`; `CHECK` constraints on `categories`, `study_profiles`, `community_comments`; `BEGIN IMMEDIATE` write serialization (`lock_writes(db)`) with `require_unchanged_session` re-checks; atomic DB commit + file rollback (`complaints_router.py:191-206`). |
| **NFR-4** | **Input Validation & Error Hygiene** | All request bodies, query parameters, and file uploads shall be strictly typed and bounded without echoing sensitive input or SQL bind values. | Pydantic v2 schemas with `extra="forbid"`, `StrictBool`, string bounds, custom `RequestValidationError` handler stripping `input` values (`main.py:48-52`), `hide_parameters=True` on SQLAlchemy engine (`database.py:14`), `Content-Length` pre-check (`main.py:34-39`), and PNG/JPEG magic-byte + MIME matching (`complaints_router.py:131-170`). |
| **NFR-5** | **Usability & Accessibility** | The interface shall support keyboard navigation, clear focus states, semantic landmarks, screen-reader-friendly chart alternatives, and WCAG AA contrast on design tokens. | Skip-to-content link (`#main-content`), semantic `<header>`/`<nav>`/`<main>`/`<aside>`/`<footer>`, native `<dialog>` modals with Escape dismissal & focus restoration, `44 px` minimum interactive control height, `prefers-reduced-motion` support, `<details>` HTML data tables paired with every Recharts chart (`Dashboard.jsx:17-26`), and 9 verified contrast pairs (`≥ 4.5:1` text, `≥ 3:1` control border in `ui-redesign.mjs:193-202`). |
| **NFR-6** | **Responsive Design** | Every public and role-specific screen shall render without horizontal overflow across desktop, tablet, and narrow mobile viewports. | CSS Grid/Flexbox fluid layout with `clamp()` typography and breakpoints at `1240`, `1024`, `900`, `768`, `480`, and `380 px`; collapsible desktop sidebar switching to native `<dialog>` mobile drawer below `1024 px`; keyboard-focusable horizontal scroll wrappers (`.table-scroll`) for wide tables; verified across `360`–`1920 px` (`112` checks/browser). |
| **NFR-7** | **Performance & Bundle Efficiency** | Initial frontend load shall avoid downloading heavy analytics charting libraries on public/student routes, and ranking/pagination shall execute in SQL rather than memory. | Route-level `React.lazy(() => import("./pages/Dashboard"))` splits Recharts into a separate lazy chunk (`400.92 kB` raw / `114.28 kB` gzip vs. `376.75 kB` / `115.60 kB` gzip initial chunk); custom deterministic `wilson_score` SQLite UDF sorts in SQL prior to `OFFSET`/`LIMIT`; duplicate comparison bounded to 50 recent open same-category rows. |
| **NFR-8** | **Maintainability & Reproducibility** | Codebase shall maintain clear separation of concerns, lint cleanliness, offline-compatible assets, and single-command local execution. | Modular FastAPI routers/schemas/scoring/utils; shared React UI primitives (`UI.jsx`, `Badge.jsx`) and CSS custom properties (`index.css`); system font stack (`Aptos`, `Segoe UI`, `system-ui`); `0` Oxlint warnings/errors; supervised `start.py` launcher with runtime, port, and readiness checks. |

---

## 4. System Architecture & Technology Stack

### 4.1 Technology Stack & Exact Pinned Versions

#### Backend Stack (`backend/requirements.txt` & Verified `.venv` Runtime)

| Layer / Component | Package / Runtime | Exact Pinned Version | Role & Engineering Justification |
| :--- | :--- | :--- | :--- |
| **Language Runtime** | Python | `3.12` (verified `3.12.14`) | Modern typing (`X \| Y`), strict `start.py` compatibility check, and wheel compatibility with pinned `bcrypt 4.0.1` and `pydantic 2.9.2`. |
| **Web / ASGI Framework** | `fastapi` | `0.115.0` | Declarative OpenAPI 3.1 generation, automatic Pydantic v2 validation, and clean dependency injection (`Depends`) for layered RBAC guards. |
| **Transitive ASGI Toolkit** | `starlette` | `0.38.6` (resolved via FastAPI) | Underlying HTTP routing, `CORSMiddleware`, `FileResponse`, and HTTP middleware pipeline. *(Has published DoS advisory — see Section 10.3.)* |
| **ASGI Server** | `uvicorn[standard]` | `0.30.6` | High-performance local ASGI server launched with `--no-access-log` to avoid leaking URL/header metadata to console logs. |
| **ORM & Database** | `sqlalchemy` + SQLite3 | `2.0.35` + stdlib SQLite | Parameterized SQL preventing injection, declarative ORM modeling across 10 tables, `connect` event hook for `PRAGMA foreign_keys=ON` and custom `wilson_score` UDF, and zero-server local file persistence. |
| **Data Validation** | `pydantic` + `email-validator` | `2.9.2` + `2.2.0` | Strict request/response contracts (`extra="forbid"`, `StrictBool`, length bounds, UTC timestamp normalization, and RFC-compliant `EmailStr`). |
| **Multipart Parsing** | `python-multipart` | `0.0.9` | Parses `multipart/form-data` grievance intake payloads with optional image uploads. *(Has published advisory — see Section 10.3.)* |
| **Password Hashing** | `passlib[bcrypt]` + `bcrypt` | `1.7.4` + `4.0.1` | Industry-standard adaptive salted password hashing configured at cost factor `12`; `bcrypt 4.0.1` pinned specifically for `passlib 1.7.4` compatibility. |
| **Token Signing** | `python-jose[cryptography]` | `3.3.0` | Symmetric HS256 JWT encoding/decoding with issuer, expiration, subject, and session-version verification. *(Has published advisories on unused JWE/OpenSSH paths — see Section 10.3.)* |
| **Algorithms & Testing** | Python stdlib (`re`, `difflib`, `math`, `unittest`) | Python `3.12` stdlib | Deterministic, zero-external-dependency implementation of priority scoring, `SequenceMatcher`, Wilson lower bound, and live-HTTP/SQLite test suites. |

#### Frontend Stack (`frontend/package.json` & `frontend/package-lock.json`)

| Layer / Component | Package / Tool | `package.json` Spec | `package-lock.json` Resolved | Active Usage & Engineering Justification |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `>=22.12.0` | Verified on `v22.23.1` (prior docs: `v24.22.1`) | Required by Vite 8 and native ESM Playwright test scripts. |
| **UI Framework** | `react` / `react-dom` | `^19.2.8` | `19.2.8` | Component-based SPA architecture with `React.lazy` code splitting, `useId` accessible form labels, and React Context session state. |
| **Client Routing** | `react-router-dom` | `^7.18.3` | `7.18.3` | Declarative SPA routing across 12 routes, URL-synchronized community feed/queue filters (`useSearchParams`), and `ProtectedRoute` UI guards. |
| **HTTP Client** | `axios` | `^1.20.0` | `1.20.0` | Centralized API client (`src/api/client.js`) sending `withCredentials: true` and `X-CampusVoice-Request: 1` automatically on all calls. |
| **Data Visualization** | `recharts` | `^3.10.1` | `3.10.1` | Responsive SVG `LineChart` (14-day trends) and horizontal `BarChart` (priority/category breakdowns) with `accessibilityLayer`, lazy-loaded only on `/dashboard`. |
| **Icons** | `lucide-react` | `^1.39.0` | `1.39.0` | Lightweight tree-shakable SVG line icons used consistently across navigation, badges, forms, and feedback banners. |
| **Styling & CSS** | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.19` / `^8.5.26` / `^10.5.4` | `3.4.19` / `8.5.26` / `10.5.4` | Tailwind base/utilities integrated with semantic CSS custom properties (`index.css`) mapped to SWSC design tokens (`tailwind.config.js`). |
| **Build & Linting** | `vite` / `@vitejs/plugin-react` / `oxlint` | `^8.2.2` / `^6.1.0` / `^1.79.0` | `8.2.2` / `6.1.1` / `1.81.0` | Fast ESM dev server with `/api` proxy (`vite.config.js`), optimized production bundling, and fast Rust-based React/hooks linting (`oxlint`). |
| **Type Stubs (Dev)** | `@types/react` / `@types/react-dom` | `^19.2.18` / `^19.2.4` | `19.2.18` / `19.2.5` | IDE JSX IntelliSense support (project uses JavaScript/JSX; no `tsc` build step). |
| **Inherited Unused Packages** *(Code Discrepancy Note)* | `framer-motion`, `date-fns`, `clsx` | `^13.1.1`, `^4.4.0`, `^2.1.1` | `13.1.1`, `4.4.0`, `2.1.1` | Retained in `frontend/package.json` from upstream CivicTrack, **but zero files in `frontend/src/` import them** (verified via full-tree search). Date formatting uses native `Intl.DateTimeFormat` (`utils/format.js`); animations use pure CSS. |
| **Containerization (Optional)** | Docker (`python:3.12-slim`, `node:22-alpine`, `nginx:alpine`) | Compose v2 | Unverified at runtime | Multi-stage Node build + Nginx SPA/reverse proxy (`client_max_body_size 6m`) + persistent `backend_data` volume. |

### 4.2 High-Level Client-Server Architecture

CampusVoice follows a layered client-server architecture with strict server-side enforcement:

1. **Presentation Layer (React 19 SPA):** Served on `http://127.0.0.1:5173` via Vite (development) or Nginx (Docker). Renders two adaptive shells (`Shell` in `Navbar.jsx`): an institutional public shell (utility bar, white masthead, footer) on public entry routes (`/`, `/about`, `/login`, `/register`) and unauthenticated views, and a role-specific workspace shell (collapsible deep-navy sidebar, top workspace header, mobile `<dialog>` drawer) for signed-in users. All API traffic uses same-origin `/api/*` paths by default (`VITE_API_URL` empty), avoiding cross-origin cookie complications.
2. **Reverse Proxy Layer (Vite Dev/Preview Proxy or Nginx):** Forwards `/api/*` requests transparently to FastAPI at `http://127.0.0.1:8000` (or `http://backend:8000` in Docker). In Docker, Nginx also serves static SPA bundles and falls back unknown frontend paths to `/index.html` (`try_files $uri $uri/ /index.html`).
3. **Application & Policy Layer (FastAPI Routers & Middleware):**
   - HTTP middleware (`protect_responses`) enforces `Content-Length` upload ceilings on `POST /api/complaints` and appends `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store` headers.
   - Five domain routers (`auth_router`, `complaints_router`, `analytics_router`, `admin_router`, `notifications_router`) plus `/api/health` handle 37 endpoints.
   - Dependency guards (`get_current_user`, `require_user`, `require_student`, `require_staff`, `require_admin`) authenticate cookies/bearer tokens, verify CSRF header `X-CampusVoice-Request: 1`, reload `is_active` and `session_version` from SQLite, and enforce ownership, department assignment, restricted visibility, and lifecycle rules.
4. **Intelligence Layer (`scoring.py`, `utils.py`):** Executes deterministic priority scoring, `SequenceMatcher` duplicate candidate scanning, SLA deadline calculation, and Wilson lower-bound scoring.
5. **Persistence Layer (SQLAlchemy 2.0 + SQLite + Private Filesystem):** Stores 10 normalized relational tables in `<DATA_DIR>/civictrack.db` with `PRAGMA foreign_keys=ON`, `BEGIN IMMEDIATE` write locks, and the registered `wilson_score(up, down)` SQLite UDF. Uploaded PNG/JPEG bytes reside outside the database in `<DATA_DIR>/uploads/` under randomized 32-hex UUID names, never exposed statically.

### 4.3 Architecture, Workflow, Lifecycle & Security Guard Diagrams

#### Diagram 4.1: System Architecture

```mermaid
flowchart LR
  Browser["React 19 SPA (Browser)"] --> Proxy["Same-Origin Proxy (Vite / Nginx)"]
  Proxy -->|"/api/*"| Middleware["FastAPI Middleware (CORS, Upload Ceiling, Security Headers)"]
  Middleware --> Routers["FastAPI Domain Routers (37 Endpoints)"]
  Routers --> Auth["Auth & RBAC Guards (HS256 JWT, HttpOnly Cookie, CSRF, session_version)"]
  Routers --> Policy["Visibility, Lifecycle & Moderation Policy"]
  Routers --> Algo["Algorithms (Priority, SequenceMatcher, Wilson, SLA)"]
  Auth --> ORM["SQLAlchemy 2.0 ORM (BEGIN IMMEDIATE Write Lock)"]
  Policy --> ORM
  Algo --> ORM
  ORM --> DB[("SQLite civictrack.db (10 Tables + wilson_score UDF)")]
  Policy --> Files[("Private uploads/ Directory (UUID PNG/JPEG)")]
```

#### Diagram 4.2: Role-Based Use Case & Workflow Overview

```mermaid
flowchart LR
  Guest["Public / Visitor"] --> Feed["Browse, Search & Sort Public Feed"]
  Guest --> ReadDisc["Read Published Public Discussions"]
  Guest --> PubStats["View Public Aggregate Totals"]

  Student["Student (citizen)"] --> Feed
  Student --> Submit["Submit Grievance & Optional Image"]
  Student --> OwnCases["Track Own Cases, Edit/Withdraw Pending & Notifications"]
  Student --> Study["Manage Private Study Profile"]
  Student --> Vote["Vote (+1/-1/Remove) on Eligible Public Cases"]
  Student --> PostDisc["Post Public Discussion Comments"]

  Staff["Department Staff"] --> DeptQueue["Work Assigned Public Queue & SLA Flags"]
  Staff --> Handle["Advance Lifecycle Status & Post Official Replies"]
  Staff --> DeptStats["View Department-Scoped Public Analytics"]

  Support["Student Support Staff (handles_restricted)"] --> DeptQueue
  Support --> RestrictedQueue["Process Assigned Restricted Cases & Attachments"]
  Support --> Handle

  Admin["Administrator"] --> GlobalQueue["View College-Wide Queue & Restricted Cases"]
  Admin --> Reassign["Reassign Open Privacy-Compatible Cases"]
  Admin --> DirMgmt["Create/Rename Departments & Manage Staff"]
  Admin --> Gov["Suspend/Reinstate Students & Moderate Comments"]
  Admin --> GlobalStats["View College-Wide Public Analytics"]
```

#### Diagram 4.3: Enforced Complaint Lifecycle State Diagram

```mermaid
stateDiagram-v2
  [*] --> Pending: Student submits grievance (POST /api/complaints)
  Pending --> Pending: Owner edits (0 upvotes and 0 downvotes, re-scores priority and duplicate)
  Pending --> Acknowledged: Assigned staff / admin (notifies owner)
  Acknowledged --> InProgress: Assigned staff / admin (notifies owner)
  InProgress --> Resolved: Assigned staff / admin (sets resolved_at, notifies owner)
  Pending --> Rejected: Assigned staff / admin (notifies owner)
  Acknowledged --> Rejected: Assigned staff / admin (notifies owner)
  InProgress --> Rejected: Assigned staff / admin (notifies owner)
  Pending --> Withdrawn: Owner withdraws (DELETE /api/complaints/{id}, hidden from public)
  Resolved --> [*]
  Rejected --> [*]
  Withdrawn --> [*]
```

#### Diagram 4.4: Request Authentication, CSRF & Visibility Guard Flow

```mermaid
flowchart TD
  Req["Incoming HTTP Request (/api/*)"] --> SizeCheck{"POST /api/complaints?"}
  SizeCheck -->|Yes| LenCheck{"Valid Content-Length <= 5 MiB + 64 KiB?"}
  LenCheck -->|No| Err411["411 Length Required / 413 Payload Too Large"]
  LenCheck -->|Yes| TokenCheck
  SizeCheck -->|No| TokenCheck{"Bearer Header or campusvoice_session Cookie?"}

  TokenCheck -->|None| PublicRoute{"Endpoint allows guest?"}
  PublicRoute -->|No| Err401["401 Authentication Required"]
  PublicRoute -->|Yes| VisGuard

  TokenCheck -->|"Cookie on Mutating Method"| CsrfCheck{"Header X-CampusVoice-Request == 1?"}
  CsrfCheck -->|No| Err403Csrf["403 Forbidden (Client Header Required)"]
  CsrfCheck -->|Yes| JwtCheck
  TokenCheck -->|"Bearer or Safe Cookie GET"| JwtCheck["Decode HS256 JWT (iss=CampusVoice, exp, numeric sub)"]

  JwtCheck -->|"Invalid / Expired"| Err401
  JwtCheck -->|Valid| DbUser["Load User from SQLite & Check is_active and session_version == ver"]
  DbUser -->|"Missing / Suspended / Stale Version"| Err401
  DbUser -->|Active| RoleCheck{"Role matches endpoint dependency?"}
  RoleCheck -->|No| Err403Role["403 Forbidden (Role Required)"]
  RoleCheck -->|Yes| VisGuard{"Case is_restricted or status == withdrawn?"}

  VisGuard -->|No| PublicResp["Return Public Summary / Detail (Official timeline only if owner or handler)"]
  VisGuard -->|Yes| OwnerOrHandler{"Caller is owner, assigned restricted staff, or admin?"}
  OwnerOrHandler -->|No| Err404["404 Not Found (Conceals Existence)"]
  OwnerOrHandler -->|Yes| PrivateResp["Return Authorized Detail / Attachment / Action"]
```

---

## 5. Database Design & Data Modeling

### 5.1 Complete 10-Table SQLite Schema Reference

Verified directly against `backend/app/models.py` and `backend/app/initialize.py`. All timestamps are stored as naive UTC `DateTime` values (`utc_now()`) and serialized with explicit UTC timezone offsets (`+00:00`) via Pydantic's `utc_timestamp` validator.

#### 1. `departments` — Campus Offices & Restricted-Handling Eligibility
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Stable numeric department identifier; allows safe renames without breaking references. |
| `name` | `VARCHAR(100)` | `UNIQUE`, `NOT NULL`, `COLLATE NOCASE` | Case-insensitive unique campus office name (e.g., `Facilities`, `Student Support`). |
| `handles_restricted` | `BOOLEAN` | `NOT NULL`, default `False` | Marks offices authorized to receive/process restricted confidential complaints (`Student Support`). |

#### 2. `users` — Students (`citizen`), Department Officers (`staff`) & Administrators (`admin`)
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Account primary key. |
| `name` | `VARCHAR` | `NOT NULL` | User display name (`2–100` chars at API). |
| `email` | `VARCHAR` | `UNIQUE`, `INDEX`, `NOT NULL` | Lowercased login email; queried case-insensitively via `func.lower(User.email)`. |
| `hashed_password` | `VARCHAR` | `NOT NULL` | Passlib bcrypt digest (`$2b$12$...` for new accounts). Never returned in API schemas. |
| `role` | `ENUM(RoleEnum)` | `NOT NULL`, default `citizen` | One of `citizen` (student), `staff`, `admin`. |
| `department` | `VARCHAR` | Nullable | Legacy CivicTrack department text label retained for migration compatibility. |
| `department_id` | `INTEGER` | `FK → departments.id`, `INDEX`, nullable | Active relational department assignment for `staff` accounts (`NULL` for students/admins). |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `True`, server default `1` | Account access flag; set `False` on admin student suspension. |
| `session_version` | `INTEGER` | `NOT NULL`, default `0`, server default `0` | Monotonic counter incremented on access state change to invalidate prior JWTs instantly. |
| `created_at` | `DATETIME` | Default `utc_now` | Account creation timestamp (UTC). |

#### 3. `categories` — Grievance Taxonomy & Routing Weights
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Category primary key. |
| `name` | `VARCHAR` | `UNIQUE`, `NOT NULL` | Unique category label (e.g., `Campus Safety`, `Student Welfare`). |
| `icon` | `VARCHAR` | Default `"alert-circle"` | Icon identifier for category catalog. |
| `base_weight` | `INTEGER` | `NOT NULL`, default `40`, `CHECK (base_weight BETWEEN 0 AND 100)` | Baseline risk weight (`w`) fed into Weighted Priority Scoring. |
| `department` | `VARCHAR` | Default `"General Services"` | Legacy department string label retained alongside FK. |
| `department_id` | `INTEGER` | `FK → departments.id`, `NOT NULL` | Default target campus office for complaints in this category. |

#### 4. `study_profiles` — Optional Private Student Academic Metadata
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `user_id` | `INTEGER` | `PK`, `FK → users.id` | 1:0..1 relationship with `users` (`cascade="all, delete-orphan"`). |
| `programme` | `VARCHAR(10)` | Nullable, `CHECK (programme IN ('BCA', 'BBM', 'BBS', 'BSW', 'Other'))` | Optional SWSC academic programme. |
| `semester` | `INTEGER` | Nullable, `CHECK (semester BETWEEN 1 AND 8)` | Optional current semester. |
| `academic_year` | `INTEGER` | Nullable, `CHECK (academic_year BETWEEN 1 AND 4)` | Optional academic year. |

#### 5. `complaints` — Core Grievance Records
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Internal numeric complaint identifier. |
| `reference_code` | `VARCHAR` | `UNIQUE`, `INDEX`, `NOT NULL` | Student-facing tracking code (`SWSC-YYMM-XXXXXXXXXXXX`). |
| `title` | `VARCHAR` | `NOT NULL` | Concise issue summary (`5–160` chars at API). |
| `description` | `TEXT` | `NOT NULL` | Detailed grievance narrative (`15–2000` chars at API). |
| `category_id` | `INTEGER` | `FK → categories.id`, `NOT NULL` | Selected grievance category. |
| `reporter_id` | `INTEGER` | `FK → users.id`, nullable | Owning student account (required for new CampusVoice filings; nullable for legacy CivicTrack guest records). |
| `reporter_name` | `VARCHAR` | Nullable | Legacy CivicTrack reporter text field retained for migrated rows. |
| `location_text` | `VARCHAR` | Nullable | Optional campus building/room location (`≤ 180` chars at API). |
| `latitude` | `FLOAT` | Nullable | Legacy CivicTrack geolocation column retained for migration compatibility (unused by CampusVoice UI/API). |
| `longitude` | `FLOAT` | Nullable | Legacy CivicTrack geolocation column retained for migration compatibility (unused by CampusVoice UI/API). |
| `image_path` | `VARCHAR` | Nullable | Randomized 32-hex filename (`<uuid4>.png` or `.jpg`) stored inside private `UPLOAD_DIR`. |
| `status` | `ENUM(StatusEnum)` | `NOT NULL`, default `pending` | Lifecycle state: `pending`, `acknowledged`, `in_progress`, `resolved`, `rejected`, `withdrawn`. |
| `priority` | `ENUM(PriorityEnum)` | `NOT NULL`, default `medium` | Derived band: `low`, `medium`, `high`, `critical`. |
| `priority_score` | `INTEGER` | `NOT NULL`, default `40` | Computed urgency score (`0–100`). |
| `upvotes` | `INTEGER` | Default `0` | Archived historical CivicTrack IP-upvote counter retained for provenance; **does not drive active CampusVoice vote totals or Wilson ranking**. |
| `is_anonymous` | `BOOLEAN` | `NOT NULL`, default `False` | Redacts reporter name (`None`) on responses when `True`. |
| `is_restricted` | `BOOLEAN` | `NOT NULL`, default `False`, server default `0`, `INDEX` | Restricts visibility/handling exclusively to owner, assigned restricted staff, and admins. |
| `possible_duplicate_of` | `INTEGER` | `FK → complaints.id`, nullable | Self-referential advisory link to highest-similarity open public same-category complaint. |
| `duplicate_similarity` | `FLOAT` | Nullable | Recorded similarity percentage (`0.0–100.0`, rounded to 1 decimal place) when `≥ 68.0%`. |
| `assigned_department` | `VARCHAR` | Nullable | Legacy CivicTrack assigned department text label retained for migration compatibility. |
| `department_id` | `INTEGER` | `FK → departments.id`, `INDEX`, nullable | Active relational department handling the complaint (required for new filings). |
| `created_at` | `DATETIME` | Default `utc_now` | Filing timestamp (UTC); drives SLA deadline calculation and sort tie-breaking. |
| `updated_at` | `DATETIME` | Default `utc_now`, `onupdate=utc_now` | Last modification timestamp (UTC); drives `sort=activity` in staff/admin queues. |
| `resolved_at` | `DATETIME` | Nullable | Resolution timestamp (UTC) set when status transitions to `resolved`; drives mean resolution hour metrics. |

#### 6. `complaint_updates` — Authorized Chronological Case Timeline
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Monotonic update ID defining strict chronological timeline order (`order_by="ComplaintUpdate.id"`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL`, `INDEX` | Parent complaint (`cascade="all, delete-orphan"`). |
| `author_name` | `VARCHAR` | Default `"System"` | `"CampusVoice"` for system events or officer/admin display name for official updates. |
| `message` | `TEXT` | `NOT NULL` | Official status note, response text, edit/withdrawal note, or reassignment notice. |
| `new_status` | `ENUM(StatusEnum)` | Nullable | Populated when the event represents a lifecycle transition; `NULL` for comments/edits/reassignments. |
| `created_at` | `DATETIME` | Default `utc_now` | Event timestamp (UTC). |

#### 7. `community_comments` — Public Student Discussion & Moderation Records
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Comment primary key; drives newest-first ordering (`id DESC`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL`, `INDEX` | Target public complaint. |
| `author_id` | `INTEGER` | `FK → users.id`, `NOT NULL` | Authoring student account (internal only; never exposed in public discussion API). |
| `display_name` | `VARCHAR` | `NOT NULL` | Rendered label (`"Anonymous student"` by default or when anonymous case owner comments; otherwise student name). |
| `message` | `TEXT` | `NOT NULL`, `CHECK (length(message) BETWEEN 1 AND 1500)` | Public student comment body. |
| `created_at` | `DATETIME` | `NOT NULL`, default `utc_now` | Comment creation timestamp (UTC). |
| `hidden_at` | `DATETIME` | Nullable | Non-null when hidden by an administrator; excluded from public lists and `comment_count`. |
| `moderated_at` | `DATETIME` | Nullable | Timestamp of most recent hide or restore moderation action. |
| `moderator_id` | `INTEGER` | `FK → users.id`, nullable | Administrator account that last moderated the comment. |

#### 8. `votes` — Active Account-Based Community Voting
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `complaint_id` | `INTEGER` | `PK`, `FK → complaints.id` | Composite primary key part 1 (enforces ≤ 1 vote per student per complaint). |
| `voter_id` | `INTEGER` | `PK`, `FK → users.id` | Composite primary key part 2. |
| `value` | `INTEGER` | `NOT NULL`, `CHECK (value IN (-1, 1))` | Vote direction: `+1` (upvote) or `-1` (downvote). |

#### 9. `notifications` — Student In-App Event Alerts
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Notification primary key (`id DESC` listing order). |
| `user_id` | `INTEGER` | `FK → users.id`, `NOT NULL`, `INDEX` | Recipient student account (`complaint.reporter_id`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL` | Linked complaint for direct deep-linking in UI. |
| `message` | `VARCHAR` | `NOT NULL` | Concise notification summary (status change, official response, or reassignment). |
| `created_at` | `DATETIME` | `NOT NULL`, default `utc_now` | Alert creation timestamp (UTC). |
| `read_at` | `DATETIME` | Nullable | Populated via `PATCH /api/notifications/{id}` when student marks read. |

#### 10. `upvotes` — Archived Legacy CivicTrack IP-Fingerprint Upvotes
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Legacy row identifier. |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, nullable | Referenced legacy complaint. |
| `voter_fingerprint` | `VARCHAR` | `INDEX`, nullable | Archived upstream IP-based fingerprint; preserved read-only during migration and unused by CampusVoice voting. |

### 5.2 Entity-Relationship Diagram (All 10 Tables)

```mermaid
erDiagram
    DEPARTMENTS o|--o{ USERS : "assigns staff"
    DEPARTMENTS ||--o{ CATEGORIES : "default routing"
    DEPARTMENTS o|--o{ COMPLAINTS : "handles"
    USERS o|--o{ COMPLAINTS : "reports"
    CATEGORIES ||--o{ COMPLAINTS : "classifies"
    COMPLAINTS o|--o{ COMPLAINTS : "possible_duplicate_of"
    COMPLAINTS ||--o{ COMPLAINT_UPDATES : "records timeline"
    USERS ||--o| STUDY_PROFILES : "saves private profile"
    COMPLAINTS ||--o{ COMMUNITY_COMMENTS : "hosts discussion"
    USERS ||--o{ COMMUNITY_COMMENTS : "authors"
    USERS o|--o{ COMMUNITY_COMMENTS : "moderates"
    COMPLAINTS ||--o{ VOTES : "receives"
    USERS ||--o{ VOTES : "casts"
    COMPLAINTS ||--o{ NOTIFICATIONS : "triggers"
    USERS ||--o{ NOTIFICATIONS : "receives"
    COMPLAINTS o|--o{ UPVOTES : "archives legacy"

    DEPARTMENTS {
      int id PK
      string name UK
      bool handles_restricted
    }
    USERS {
      int id PK
      string name
      string email UK
      string hashed_password
      string role
      string department
      int department_id FK
      bool is_active
      int session_version
      datetime created_at
    }
    CATEGORIES {
      int id PK
      string name UK
      string icon
      int base_weight
      string department
      int department_id FK
    }
    STUDY_PROFILES {
      int user_id PK,FK
      string programme
      int semester
      int academic_year
    }
    COMPLAINTS {
      int id PK
      string reference_code UK
      string title
      text description
      int category_id FK
      int reporter_id FK
      string reporter_name
      string location_text
      float latitude
      float longitude
      string image_path
      string status
      string priority
      int priority_score
      int upvotes
      bool is_anonymous
      bool is_restricted
      int possible_duplicate_of FK
      float duplicate_similarity
      string assigned_department
      int department_id FK
      datetime created_at
      datetime updated_at
      datetime resolved_at
    }
    COMPLAINT_UPDATES {
      int id PK
      int complaint_id FK
      string author_name
      text message
      string new_status
      datetime created_at
    }
    COMMUNITY_COMMENTS {
      int id PK
      int complaint_id FK
      int author_id FK
      string display_name
      text message
      datetime created_at
      datetime hidden_at
      datetime moderated_at
      int moderator_id FK
    }
    VOTES {
      int complaint_id PK,FK
      int voter_id PK,FK
      int value
    }
    NOTIFICATIONS {
      int id PK
      int user_id FK
      int complaint_id FK
      string message
      datetime created_at
      datetime read_at
    }
    UPVOTES {
      int id PK
      int complaint_id FK
      string voter_fingerprint
    }
```

### 5.3 Concurrency, Integrity & Additive Migration Architecture

1. **Per-Connection SQLite Hardening (`backend/app/database.py`):**
   - An SQLAlchemy `@event.listens_for(engine, "connect")` hook executes `PRAGMA foreign_keys=ON` on every opened SQLite connection so foreign key integrity is strictly enforced at the storage layer (unlike SQLite's default off-state).
   - The same hook registers `connection.create_function("wilson_score", 2, wilson_score, deterministic=True)`, enabling `ORDER BY wilson_score(upvotes, downvotes) DESC` inside SQLite queries before `OFFSET`/`LIMIT` pagination.
   - `create_engine(..., connect_args={"check_same_thread": False}, hide_parameters=True)` allows multi-threaded FastAPI workers while preventing SQL bind parameters from appearing in exception tracebacks.
2. **Serialized Write Locking (`lock_writes(db)`):**
   - All critical mutating flows—complaint creation, pending edit/withdraw, voting (`PUT`/`DELETE`), public comment posting, study-profile updates, staff status transitions, official responses, reassignment, student suspension, comment moderation, schema initialization, and demo seeding—issue `BEGIN IMMEDIATE` before reading mutable state.
   - This acquires SQLite's `RESERVED` write lock upfront, preventing lost-update races (such as concurrent vote toggles, editing a complaint simultaneously as a vote arrives, or a suspended student sneaking a write in mid-transaction via `require_unchanged_session(db, user)`).
3. **Filesystem Transaction Compensation (`complaints_router.py:191-206`):**
   - During `POST /api/complaints`, the ORM flushes the complaint and initial timeline entry, writes the attachment exclusively (`open("xb")`) inside `UPLOAD_DIR`, and commits SQLite. If any exception occurs after file creation, the handler executes `upload.unlink(missing_ok=True)` to prevent orphaned files on ordinary errors (only a sudden hard process crash between disk write and commit could leave an orphan).
4. **Additive Schema Migration (`PRAGMA user_version` `0 → 1 → 2` in `backend/app/initialize.py`):**
   - Runs automatically and idempotently on FastAPI startup inside a `BEGIN IMMEDIATE` transaction.
   - **Forward-version guard:** Raises `RuntimeError("Database requires a newer CampusVoice version.")` if `PRAGMA user_version > 2`, preventing older binaries from corrupting newer schemas.
   - **Version `0 → 1` (`migrate_civictrack`):** Creates any missing tables via `Base.metadata.create_all`, adds `department_id` (plus indexes) to `users`, `categories`, and `complaints`, inserts distinct trimmed legacy department strings into `departments`, backfills `department_id` from legacy text labels, adds `is_restricted` (indexed, default `0`) and `duplicate_similarity` to `complaints`, and upserts the 6 SWSC departments and categories via `ON CONFLICT DO NOTHING` while marking `Student Support` with `handles_restricted = 1`. Historical CivicTrack rows, `upvotes` records, and legacy priorities remain untouched.
   - **Version `1 → 2`:** Ensures `study_profiles` and `community_comments` tables exist, adds `is_active` (`NOT NULL DEFAULT 1`) and `session_version` (`NOT NULL DEFAULT 0`) to `users` if absent, and sets `PRAGMA user_version = 2`.

### 5.4 Default Seeded Campus Catalog & Optional Demo Fixtures

#### Always-Initialized SWSC Catalog (`backend/app/initialize.py`)
| Category Name | Icon Identifier | Base Weight (`w`) | Default Department | `handles_restricted` / `requires_restricted` |
| :--- | :--- | :---: | :--- | :---: |
| **Campus Safety** | `shield-alert` | `56` | Campus Safety | `False` |
| **Student Welfare** | `heart-handshake` | `40` | Student Support | **`True`** (Restricted enforced automatically) |
| **IT and Connectivity** | `wifi` | `36` | IT Services | `False` |
| **Academic Services** | `graduation-cap` | `30` | Academic Affairs | `False` |
| **Campus Facilities** | `building-2` | `25` | Facilities | `False` |
| **Library Services** | `books` | `18` | Library | `False` |

#### Opt-In Synthetic Demo Seed (`python -m app.seed --demo`)
Executes **only** when `users` and `complaints` are both completely empty; otherwise prints `"Accounts or complaints already exist. Demo seed skipped."` All 7 synthetic accounts share password `CampusVoice-Demo-2026`:

- **7 Seeded Accounts:** `admin@swsc.example.com` (`admin`), `facilities@swsc.example.com` (`staff` → Facilities), `support@swsc.example.com` (`staff` → Student Support), `it@swsc.example.com` (`staff` → IT Services), `student1@swsc.example.com` (`citizen`), `student2@swsc.example.com` (`citizen`), `student3@swsc.example.com` (`citizen`, owner of the 6 seeded cases).
- **6 Seeded Cases (owned by `student3`):**
  1. *Broken fan in SWSC Room B204* — Campus Facilities (`pending`, public, 0 votes)
  2. *Loose handle on the library study room door* — Library Services (`acknowledged`, public, **2 up / 0 down** from `student1` & `student2`, Wilson `0.34237`)
  3. *Intermittent Wi-Fi in the computing lab* — IT and Connectivity (`in_progress`, public, 0 votes)
  4. *Missing study chair in the library* — Library Services (`pending`, public, **1 up / 1 down** from `student1` & `student2`, Wilson `0.09453`)
  5. *Account portal fails to load in Lab 2* — IT and Connectivity (`resolved`, public, 0 votes)
  6. *Private advising appointment request* — Student Welfare (`pending`, **`is_restricted = True`, `is_anonymous = True`**, routed to Student Support)

---

## 6. Intelligent Algorithms, Formulas & Evaluation

All three algorithms reside in `backend/app/scoring.py` and `backend/app/utils.py`. None rely on opaque machine-learning models; all are deterministic, transparent, and reproducible via `backend/evaluate_algorithms.py` against `backend/evaluation/fixtures.json`.

### 6.1 Algorithm 1: Weighted Priority Scoring

#### Mathematical Formulation
Given a complaint's combined text $T = \text{title} + \text{" "} + \text{description}$ and its category base weight $w \in [0, 100]$:

1. **Whitespace & Case Normalization:** $T_{\text{norm}} = \text{" ".join}(T.\text{casefold}().\text{split}())$.
2. **Whole-Word Tier Matching:** Evaluate compiled regex patterns $\texttt{\textbackslash b(?:term}_1\texttt{|term}_2\texttt{|...)\textbackslash b}$ in strict descending severity order (Critical → High → Medium) and select the **first (strongest) matching tier's** boost $b$ and safety floor $f$ (or $(0, 0)$ if no term matches). Matching only the strongest tier prevents low-severity keywords from stacking additively onto high-severity alerts.
3. **Bounded Score Computation:**
   $$\text{score} = \min\Big(100,\; \max\big(f,\; w + b\big)\Big)$$

#### Exact Keyword Tiers, Boosts & Safety Floors (`backend/app/scoring.py:5-16`)
| Tier | Boost ($b$) | Safety Floor ($f$) | Complete Exact Keyword List (Word-Boundary Regex) |
| :--- | :---: | :---: | :--- |
| **Critical** | `+28` | `80` | `fire`, `explosion`, `collapse`, `gas leak`, `electrocution`, `unconscious`, `sparking wire`, `live wire`, `flooding`, `structural crack`, `sewage overflow`, `attack`, `bleeding`, `trapped`, `life threatening`, `life-threatening` |
| **High** | `+16` | `60` | `danger`, `dangerous`, `urgent`, `emergency`, `leak`, `broken pipe`, `power outage`, `harassment`, `theft`, `robbery`, `injury`, `hazard` |
| **Medium** | `+6` | `0` | `noise`, `garbage`, `littering`, `parking`, `water supply`, `overflowing bin` |
| **None** | `+0` | `0` | Any text matching none of the above terms |

#### Priority Bands & Operational SLA Targets (`scoring.py:17`, `utils.py:33-41`)
| Priority Band | Score Range | SLA Target (Hours) | SLA Breach Rule (`is_sla_breached`) |
| :--- | :---: | :---: | :--- |
| **Critical** | `80 – 100` | `24 h` | `status in (pending, acknowledged, in_progress)` AND `utc_now() > created_at + timedelta(hours=24)` |
| **High** | `60 – 79` | `72 h` | `status in (pending, acknowledged, in_progress)` AND `utc_now() > created_at + timedelta(hours=72)` |
| **Medium** | `35 – 59` | `168 h` (7 days) | `status in (pending, acknowledged, in_progress)` AND `utc_now() > created_at + timedelta(hours=168)` |
| **Low** | `0 – 34` | `336 h` (14 days) | `status in (pending, acknowledged, in_progress)` AND `utc_now() > created_at + timedelta(hours=336)` |

#### Worked Examples & Vote-Isolation Rationale
- **Safety Floor Guarantee:** `"SWSC FIRE near the lab"` filed under `Library Services` ($w = 18$) matches the Critical tier ($b = 28, f = 80$): $\min(100, \max(80, 18 + 28)) = 80$ (**Critical**), ensuring misclassified life-safety reports still receive a 24-hour SLA.
- **Word-Boundary Precision:** `"Firewall blocks a website"` under `IT and Connectivity` ($w = 36$) does **not** trigger `"fire"` because `\b` requires whole-word boundaries, yielding $36$ (**Medium**).
- **Live-Wire Campus Safety:** `"Live wire near the SWSC west stairwell"` under `Campus Safety` ($w = 56$) yields $\min(100, \max(80, 56 + 28)) = 84$ (**Critical**).
- **Vote Isolation Design:** Unlike upstream CivicTrack (which added a capped upvote bonus to priority), CampusVoice removes votes completely from `score_priority`. Consequently, coordinated downvotes can never demote a safety hazard (`84/100` remains Critical even when downvoted), while viral minor annoyances cannot displace genuine emergencies in staff queues.

### 6.2 Algorithm 2: Duplicate Complaint Detection

Implemented in `scoring.py:28-36` and `utils.py:21-30`:

1. **Candidate Pool Construction:** Executed only for **public** complaints (`not case.is_restricted`) on submission (`POST /api/complaints`) and eligible owner edits (`PATCH /api/complaints/{id}`). Queries up to **50** most recent **open** (`pending`, `acknowledged`, `in_progress`), **public** (`is_restricted = False`, `status != withdrawn`), **same-category** complaints excluding the case's own ID, ordered by `created_at DESC, id DESC`. **Restricted cases never enter candidate search and never receive duplicate suggestions.**
2. **Text Normalization:** Strips punctuation and underscores, folds case, and collapses whitespace:
   $$\text{normalize}(s) = \text{" ".join}\big(\texttt{re.findall}(\texttt{r"[\textasciicircum\textbackslash W\_]+"},\; s.\text{casefold}())\big)$$
3. **Symmetric Sequence Similarity:** Sorts the normalized pair `(first, second) = sorted((normalize(left), normalize(right)))` so similarity is strictly symmetric regardless of argument order. Computes Python's `difflib.SequenceMatcher(None, first, second, autojunk=False).ratio()`:
   $$\text{ratio} = \frac{2M}{T}$$
   where $M$ is the total number of matching characters across longest contiguous matching subsequences and $T = |\text{first}| + |\text{second}|$ is the combined length (`0.0` if either string is empty). Disabling `autojunk=False` prevents Python's heuristic from ignoring repeated characters in longer descriptions.
4. **Thresholding, Tie-Breaking & Advisory Behavior:** Selects the candidate maximizing `ratio`. Because `recent` is pre-ordered by `(created_at DESC, id DESC)` and Python's `max(..., key=lambda pair: pair[0])` retains the first maximal element, exact similarity ties deterministically prefer the **newer** complaint and then the **higher ID**. If $\text{ratio} \ge 0.68$ (`DUPLICATE_THRESHOLD`), stores `possible_duplicate_of = match_id` and `duplicate_similarity = round(ratio * 100, 1)`. The match is **strictly advisory** (never auto-merges or blocks submission) and is shown only to authorized viewers (owner/handler) if the referenced target remains public.

### 6.3 Algorithm 3: Wilson Score Community Ranking

Implemented in `scoring.py:39-48`, registered in SQLite via `database.py:20`, and invoked in SQL ordering at `complaints_router.py:265`:

#### Mathematical Formulation
For a complaint with $u$ account-based upvotes, $d$ downvotes, total votes $n = u + d$, observed positive proportion $\hat{p} = \frac{u}{n}$, and 95% two-sided normal critical value $z = 1.96$:

$$W(u, d) = \begin{cases} 0.0 & \text{if } n = 0 \\[6pt] \max\!\left(0.0,\; \dfrac{\hat{p} + \dfrac{z^2}{2n} - z \sqrt{\dfrac{\hat{p}(1 - \hat{p}) + \dfrac{z^2}{4n}}{n}}}{1 + \dfrac{z^2}{n}}\right) & \text{if } n > 0 \end{cases}$$

Clipping via `max(0.0, ...)` prevents minuscule negative floating-point artifacts when $u = 0, d > 0$.

#### SQL-Level Ranking & Deterministic Tie-Breaking
On `GET /api/complaints?sort=community`, SQLAlchemy computes correlated scalar subqueries for `upvotes` and `downvotes` from the `votes` table and orders directly in SQL prior to pagination:

```sql
ORDER BY wilson_score(upvotes, downvotes) DESC, complaints.created_at DESC, complaints.id DESC
LIMIT :page_size OFFSET :offset
```

This avoids the classic naive-ranking flaw (where 1 upvote / 0 downvotes = 100% would outrank 90 upvotes / 10 downvotes = 90%) and prevents cross-page ordering drift.

### 6.4 Quantitative Benchmark Results (Live-Verified)

Executed via `backend/.venv/Scripts/python.exe evaluate_algorithms.py` against the handcrafted synthetic dataset in `backend/evaluation/fixtures.json`:

#### A. Weighted Priority Scoring Benchmark
- **Result:** **`18 / 18` (`100.0%`)** exact matches on both numeric `priority_score` and `priority` band label.
- **Coverage:** Band boundaries (`34→low`, `35→medium`, `59→medium`, `60→high`, `79→high`, `80→critical`), uppercase/extra-whitespace normalization, tier precedence (`"Live wire, urgent injury and littering"` → Critical `+28` only), safety floors (`Library` + `"fire"` → `80`, `Facilities` + `"danger"` → `60`), whole-word non-trigger (`"Firewall"` → `36`), and upper saturation cap (`100`).
- **Live API & Browser Confirmation:** Downvoting a Critical Campus Safety live-wire case (`84/100`) left `priority_score = 84` unchanged in both `test_f_priority_duplicate_and_vote_isolation` and `browser-smoke.mjs`.

#### B. Duplicate Detection Threshold Sensitivity & Confusion Matrix (16 Labeled Pairs: 8 Duplicates, 8 Distinct)

| Threshold | TP | FP | TN | FN | Accuracy | Precision $\frac{\text{TP}}{\text{TP}+\text{FP}}$ | Recall $\frac{\text{TP}}{\text{TP}+\text{FN}}$ | F1 Score | Notes |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `0.55` (Inherited CivicTrack) | 6 | 4 | 4 | 2 | `0.625` | `0.600` | `0.750` | `0.667` | Higher false-positive noise on templated faults (`n2`, `n8`). |
| **`0.68` (Implemented SWSC)** | **5** | **2** | **6** | **3** | **`0.688`** | **`0.714`** | **`0.625`** | **`0.667`** | **Selected operating point:** maximizes Precision while retaining peak F1 (`0.667`), cleanly separating `n2` (`0.6667`) from `d8` (`0.6822`). |
| `0.78` (Strict) | 4 | 2 | 6 | 4 | `0.625` | `0.667` | `0.500` | `0.571` | Loses recall on reordered phrasing (`d8`) without eliminating template FPs (`n1`, `n4`). |

**Complete Per-Pair Similarity Breakdown at Threshold `0.68`:**

| Pair ID | Ground Truth | Computed Similarity | Classification at `0.68` | Diagnostic Cause |
| :---: | :---: | :---: | :---: | :--- |
| `d1` | Duplicate (`True`) | `0.9573` | **TP** | Minor wording variation on Room B204 fan. |
| `d2` | Duplicate (`True`) | `1.0000` | **TP** | Uppercase + exclamation mark normalized identically. |
| `d3` | Duplicate (`True`) | `0.8905` | **TP** | Near-identical library Wi-Fi phrasing. |
| `d4` | Duplicate (`True`) | `0.8065` | **TP** | Tense/ordinal variation on west stairwell tap leak. |
| `d5` | Duplicate (`True`) | `0.5649` | **FN** | Clause-order inversion (*"login page shows a blank screen"* vs. *"blank screen appears on... login page"*). |
| `d6` | Duplicate (`True`) | `0.2617` | **FN** | Full lexical paraphrase (*"Seat missing from library study table three"* vs. *"workstation three in the reading hall... nowhere to sit"*). |
| `d7` | Duplicate (`True`) | `0.3133` | **FN** | Synonym paraphrase (*"Exposed electrical cable in the entrance stairway"* vs. *"Bare wire hangs by the lobby steps"*). |
| `d8` | Duplicate (`True`) | `0.6822` | **TP** | Sentence transposition just above `0.68` boundary. |
| `n1` | Distinct (`False`) | `0.9649` | **FP** | Identical template differing only by room number (`Room B204` vs. `Room B401`). |
| `n2` | Distinct (`False`) | `0.6667` | **TN** | Same room/device (`Lab 2 projector`) with distinct fault (`flickers` vs. `missing remote`); blocked by `0.68`. |
| `n3` | Distinct (`False`) | `0.2957` | **TN** | Unrelated library issues. |
| `n4` | Distinct (`False`) | `0.7850` | **FP** | Parallel syntactic structure (`beside the west/east stairwell on floor 2/3`) despite different faults (water tap vs. door lock). |
| `n5` | Distinct (`False`) | `0.1849` | **TN** | Unrelated portal issues. |
| `n6` | Distinct (`False`) | `0.2400` | **TN** | Unrelated facility issues. |
| `n7` | Distinct (`False`) | `0.3261` | **TN** | Unrelated safety/attendance reports. |
| `n8` | Distinct (`False`) | `0.6047` | **TN** | Same Lab A12 template with distinct fault; blocked by `0.68`. |

#### C. Wilson Score Community Ranking Benchmark
- **Result:** **`10 / 10` (`100.0%`)** distributions matched reference values within `abs_tol = 0.00001`.

| Fixture Name | Upvotes ($u$) | Downvotes ($d$) | Observed Share ($\hat{p}$) | Computed Wilson Score | Reference Value |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `zero` | `0` | `0` | — | `0.00000` | `0.00000` |
| `all_negative` | `0` | `10` | `0.000` | `0.00000` | `0.00000` |
| `one_positive` | `1` | `0` | `1.000` | `0.20654` | `0.20654` |
| `mixed` | `2` | `1` | `0.667` | `0.20765` | `0.20765` |
| `balanced` | `10` | `10` | `0.500` | `0.29929` | `0.29930` |
| `two_positive` | `2` | `0` | `1.000` | `0.34237` | `0.34237` |
| `same_distribution` | `2` | `0` | `1.000` | `0.34237` | `0.34237` |
| `scaled_balance` | `50` | `50` | `0.500` | `0.40383` | `0.40383` |
| `many_positive` | `10` | `2` | `0.833` | `0.55196` | `0.55196` |
| `high_support` | `90` | `10` | `0.900` | `0.82563` | `0.82563` |

### 6.5 Known Algorithmic Limitations
1. **Priority Lexical Blind Spots:** Fixed English word-boundary lists cannot detect negation (`"no fire hazard"`), sarcasm, quoted context, misspellings, or Nepali/Romanized Nepali phrasing.
2. **Character-Level Similarity Trade-offs:** `SequenceMatcher` captures surface character overlap rather than semantic equivalence—causing false negatives on synonym paraphrases (`d6`, `d7`) and false positives when identical templates differ only by a critical location token (`Room B204` vs. `Room B401` in `n1`). Additionally, the 50-case window misses older unresolved duplicates in high-volume periods.
3. **Community Sample Bias & Small Fixture Scope:** Wilson ranking mathematically accounts for small sample variance, but self-registration without enrollment verification and voluntary participation limit the statistical representativeness of campus-wide consensus. Moreover, benchmark metrics reflect 18 priority, 16 duplicate, and 10 Wilson handcrafted synthetic fixtures rather than real institutional grievance corpora.

---

## 7. Implementation Details (Backend & Frontend)

### 7.1 Backend Module Map & Complete REST API Reference

#### Backend Module Map (`backend/`)
| File Path | Responsibility |
| :--- | :--- |
| `backend/app/main.py` | FastAPI application instance (`version="1.0.0"`), startup lifespan (`initialize_database`), explicit CORS allowlist middleware, `protect_responses` HTTP middleware (upload `Content-Length` guard + security headers), sanitized `422` validation handler, router registration, and `GET /api/health`. |
| `backend/app/database.py` | Data directory resolution (`CAMPUSVOICE_DATA_DIR` / `CIVICTRACK_DATA_DIR` / `backend/app`), SQLAlchemy engine (`hide_parameters=True`), SQLite `connect` listener (`PRAGMA foreign_keys=ON`, `wilson_score` UDF), `SessionLocal`, `get_db`, and `lock_writes` (`BEGIN IMMEDIATE`). |
| `backend/app/models.py` | 10 SQLAlchemy ORM table classes, `RoleEnum`, `StatusEnum`, `PriorityEnum`, relationships, composite keys, `CHECK` constraints, and `utc_now()`. |
| `backend/app/schemas.py` | Strict Pydantic v2 request/response contracts (`extra="forbid"`, `StrictBool`, bcrypt byte validator, UTC timestamp serializer, server-computed UI capability flags on `ComplaintDetailOut`). |
| `backend/app/initialize.py` | Idempotent schema creation, 6-category SWSC `CATALOG`, and additive migrations (`PRAGMA user_version` `0 → 1 → 2` + forward-version guard `> 2`). |
| `backend/app/auth.py` | Secret-key configuration, Passlib bcrypt cost-12 hashing, HS256 JWT creation/decoding, `HttpOnly; SameSite=Strict` cookie helper, `X-CampusVoice-Request` CSRF check, `session_version` verification, `require_unchanged_session`, RBAC dependencies, and `create_user`. |
| `backend/app/scoring.py` | `score_priority`, `normalize`, `sequence_similarity`, `wilson_score`, `KEYWORD_TIERS`, `PRIORITY_BANDS`, and `DUPLICATE_THRESHOLD = 0.68`. |
| `backend/app/utils.py` | `generate_reference_code`, `public_complaints` query scope, `find_possible_duplicate`, `OPEN_STATUSES`, `sla_hours_for_priority`, and `is_sla_breached`. |
| `backend/app/seed.py` | Standalone CLI supporting `--demo` (explicit non-destructive 7-user / 6-case fixture seeder) and `--admin EMAIL` (interactive administrator provisioning). |
| `backend/app/routers/auth_router.py` | Registration, login (blocking legacy CivicTrack demo credentials), logout, current-user introspection, and private study-profile updates (5 endpoints). |
| `backend/app/routers/complaints_router.py` | Categories, intake + magic-byte upload validation, public/owner/queue listings, batch vote-state, visibility-guarded detail, attachment download, pending edit/withdraw, voting, public discussion, staff lifecycle/comments, and admin reassignment (17 endpoints). |
| `backend/app/routers/analytics_router.py` | Public summary totals and staff/admin public-only operational analytics with 14-day UTC trends and per-department performance (2 endpoints). |
| `backend/app/routers/admin_router.py` | Department create/rename, staff directory/creation/reassignment, student directory/suspension, and comment moderation queue/visibility (10 endpoints). |
| `backend/app/routers/notifications_router.py` | Paginated owner-scoped notification feed and mark-read endpoint (2 endpoints). |
| `backend/evaluate_algorithms.py` | CLI runner verifying `scoring.py` directly against `backend/evaluation/fixtures.json`. |
| `backend/tests/test_workflows.py` | 10 live-HTTP + SQLite end-to-end tests spawning a real Uvicorn subprocess on an ephemeral port with disposable temp storage. |
| `backend/tests/test_migration.py` | 2 isolated SQLite migration tests verifying CivicTrack `v0 → v2` (using `legacy_schema.sql`) and CampusVoice `v1 → v2` upgrades and idempotency. |

#### Complete REST API Endpoint Reference (All 37 Endpoints Verified in Source)

| # | Method | Endpoint Path | Auth / Role | Core Behavior & Contract | Key HTTP Status Codes |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/health` | Public | Returns `{"status": "ok", "service": "CampusVoice – SWSC"}`. | `200` |
| 2 | `POST` | `/api/auth/register` | Public | Creates `citizen` account (`name`, `email`, `password` 10–72 bytes, optional `study_profile`); sets `HttpOnly` cookie and returns `Token`. | `201`, `409`, `422` |
| 3 | `POST` | `/api/auth/login` | Public | Authenticates active account, blocks legacy CivicTrack demo passwords, sets cookie, returns `Token`. | `200`, `401`, `422` |
| 4 | `POST` | `/api/auth/logout` | Header `X-CampusVoice-Request: 1` | Deletes `campusvoice_session` cookie (`path=/api`). | `204`, `403` |
| 5 | `GET` | `/api/auth/me` | Signed in | Returns `SessionUserOut` (including `department`, `department_id`, and private `study_profile`). | `200`, `401` |
| 6 | `PUT` | `/api/auth/study-profile` | Student (`citizen`) | Replaces or clears (when all fields null) optional `programme`, `semester` (1–8), `academic_year` (1–4) under `BEGIN IMMEDIATE`. | `200`, `401`, `403`, `422` |
| 7 | `GET` | `/api/complaints/categories` | Public | Lists categories alphabetically with `base_weight`, default `department`, and `requires_restricted`. | `200` |
| 8 | `POST` | `/api/complaints` | Student (`citizen`) | Form intake (`title`, `description`, `category_id`, optional `location_text`, `is_anonymous`, `is_restricted`, optional PNG/JPEG `image ≤ 5 MiB`). Auto-routes, scores priority/duplicate, saves file, adds initial timeline. | `201`, `401`, `403`, `404`, `411`, `413`, `415`, `422`, `503` |
| 9 | `GET` | `/api/complaints` | Public | Paginated (`page` 1–100000, `page_size` 1–100, default 12) public non-withdrawn list with `status`, `category_id`, `priority`, `department`, `search`, and `sort` (`priority`, `newest`, `oldest`, `upvotes`, `community`). | `200`, `422` |
| 10 | `GET` | `/api/complaints/mine` | Student (`citizen`) | Paginated (default `20`) complaints owned by `user.id` (incl. restricted & withdrawn) plus `status_totals` across all owned rows. | `200`, `401`, `403` |
| 11 | `GET` | `/api/complaints/queue` | Staff / Admin | Paginated (default `20`) authorized queue (`staff`: own `department_id`, non-restricted unless `handles_restricted`; `admin`: college-wide). Supports `status`, `search`, `sort` (`priority` \| `activity`). | `200`, `401`, `403` |
| 12 | `GET` | `/api/complaints/vote-state` | Student (`citizen`) | Accepts 1–12 repeated `ids` params; returns `{complaint_id: 1 \| -1 \| null}` exclusively for eligible open public non-owned cases. | `200`, `401`, `403`, `422` |
| 13 | `GET` | `/api/complaints/{complaint_id}` | Visibility-scoped | Returns `ComplaintDetailOut` with server-computed capability flags (`can_vote`, `can_edit`, `can_withdraw`, `allowed_statuses`, `can_respond`, `can_reassign`). Conceals restricted/withdrawn via `404`; omits timeline/duplicate/attachment for public non-owners. | `200`, `404` |
| 14 | `GET` | `/api/complaints/{complaint_id}/discussion` | Public | Paginated (20/page, `id DESC`) published (`hidden_at IS NULL`) discussion comments on public non-withdrawn cases. | `200`, `404` |
| 15 | `POST` | `/api/complaints/{complaint_id}/discussion` | Student (`citizen`) | Posts public student comment (`message` 1–1500 chars, `is_anonymous` default `True`; forced anonymous if owner of anonymous case) on open public cases. | `201`, `401`, `403`, `404`, `409`, `422` |
| 16 | `GET` | `/api/complaints/{complaint_id}/attachment` | Owner / Handler | Streams verified local PNG/JPEG (regex filename check, non-symlink, 8-byte signature check) as `application/octet-stream`. | `200`, `401`, `404` |
| 17 | `PATCH` | `/api/complaints/{complaint_id}` | Student Owner | Edits `title`, `description`, `location_text` while `pending` and `0` current votes; re-runs priority & duplicate scoring and logs update. | `200`, `401`, `403`, `404`, `409`, `422` |
| 18 | `DELETE` | `/api/complaints/{complaint_id}` | Student Owner | Withdraws a `pending` complaint (`status = withdrawn`), logs timeline entry, preserves history. | `204`, `401`, `403`, `404`, `409` |
| 19 | `PUT` | `/api/complaints/{complaint_id}/vote` | Eligible Student | Upserts vote (`{"value": 1}` or `{"value": -1}`, strict int) on open public non-owned case under `BEGIN IMMEDIATE`; idempotent on repeat. | `200`, `401`, `403`, `404`, `422` |
| 20 | `DELETE` | `/api/complaints/{complaint_id}/vote` | Eligible Student | Removes caller's vote row if present; idempotent; returns refreshed `ComplaintDetailOut`. | `200`, `401`, `403`, `404` |
| 21 | `PATCH` | `/api/complaints/{complaint_id}/status` | Assigned Handler / Admin | Advances status strictly per `NEXT_STATUSES` with optional `message`; sets `resolved_at` on `resolved`; notifies owner. | `200`, `401`, `403`, `404`, `409`, `422` |
| 22 | `POST` | `/api/complaints/{complaint_id}/comment` | Assigned Handler / Admin | Appends official timeline response on open case and creates owner notification. | `200`, `401`, `403`, `404`, `409`, `422` |
| 23 | `PATCH` | `/api/complaints/{complaint_id}/assignment` | Admin | Reassigns open case to another department where `department.handles_restricted == case.is_restricted`; logs update & notifies owner. | `200`, `401`, `403`, `404`, `409`, `422` |
| 24 | `GET` | `/api/analytics/public` | Public | Returns public non-withdrawn `total_complaints`, `resolved`, `in_progress`, `pending`, and sorted `departments` list. | `200` |
| 25 | `GET` | `/api/analytics` | Staff / Admin | Returns `AnalyticsOut` (public non-withdrawn only: counts, breakdowns, `department_performance`, 14-day UTC trend, `avg_resolution_hours`, `sla_breaches`), dept-scoped for `staff` and college-wide for `admin`. | `200`, `401`, `403` |
| 26 | `GET` | `/api/admin/departments` | Admin | Lists all departments ordered by `name`. | `200`, `401`, `403` |
| 27 | `POST` | `/api/admin/departments` | Admin | Creates new non-restricted department (`name` 2–100 chars, `NOCASE` unique). | `201`, `401`, `403`, `409`, `422` |
| 28 | `PATCH` | `/api/admin/departments/{department_id}` | Admin | Renames existing department while preserving stable integer ID. | `200`, `401`, `403`, `404`, `409`, `422` |
| 29 | `GET` | `/api/admin/staff` | Admin | Lists all `staff` users ordered by `name, id`. | `200`, `401`, `403` |
| 30 | `POST` | `/api/admin/staff` | Admin | Provisions `staff` user bound to an existing `department_id`. | `201`, `401`, `403`, `404`, `409`, `422` |
| 31 | `PATCH` | `/api/admin/staff/{user_id}` | Admin | Updates a `staff` user's `department_id`. | `200`, `401`, `403`, `404`, `422` |
| 32 | `GET` | `/api/admin/students` | Admin | Paginated (20/page) `citizen` directory with optional `search` (name/email); omits `study_profile` & `session_version`. | `200`, `401`, `403` |
| 33 | `PATCH` | `/api/admin/students/{user_id}/access` | Admin | Toggles `is_active` (`StrictBool`) on a `citizen` account; increments `session_version` on change to revoke prior sessions. | `200`, `401`, `403`, `404`, `422` |
| 34 | `GET` | `/api/admin/comments` | Admin | Paginated (20/page) public-case moderation queue filtered by `state=published` (default) or `state=hidden`. | `200`, `401`, `403`, `422` |
| 35 | `PATCH` | `/api/admin/comments/{comment_id}` | Admin | Sets `hidden` (`StrictBool`) on a public-case comment, updating `hidden_at`, `moderated_at`, and `moderator_id`. | `200`, `401`, `403`, `404`, `422` |
| 36 | `GET` | `/api/notifications` | Student (`citizen`) | Lists caller's notifications (`id DESC`, 20/page). | `200`, `401`, `403` |
| 37 | `PATCH` | `/api/notifications/{notification_id}` | Student (`citizen`) | Marks an owned notification read (`read_at = utc_now()`); returns `404` for other users' IDs. | `200`, `401`, `403`, `404` |

*(FastAPI additionally serves interactive Swagger UI at `/docs` and the offline-compatible OpenAPI 3.1 schema at `/openapi.json`.)*

### 7.2 Frontend Architecture, Design System & Accessibility

#### Route Map (`frontend/src/App.jsx`)
| Route Path | Component | Access Guard (`ProtectedRoute`) | Shell Mode | Key Functionality |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `Home` | Public | Public shell | Institutional hero (`campus-community.webp`), role-aware CTAs, 3-step journey strip, confidentiality explainer, top-3 Wilson community highlights. |
| `/about` | `About` | Public | Public shell | 3-step grievance process, `#privacy` anonymity vs. restricted explainer, overview of the 3 backend algorithms. |
| `/login` | `Login` | Public | Public shell | Editorial 2-column `AuthFrame`, password visibility toggle, role-based post-login redirect (`/my-reports` or `/dashboard`). |
| `/register` | `Register` | Public | Public shell | Student registration with client-side 72-byte UTF-8 check and expandable optional `StudyFields`. |
| `/reports` | `Reports` | Public / Signed in | Public or Workspace | URL-backed search, 4 filters (Category, Department, Status, Priority), 5 sort modes, inline `VoteRail` powered by `/vote-state`, comment counts, Wilson score display, 9/page pagination. |
| `/reports/:id` | `ReportDetail` | Public / Signed in (API-scoped) | Public or Workspace | Full case summary, priority bar, authorized attachment link, advisory duplicate banner, vote buttons, `CommunityDiscussion`, guarded edit/withdraw modal (`<dialog>`), staff lifecycle/response composer, admin reassignment, private chronological timeline. |
| `/submit` | `Submit` | `roles={["citizen"]}` | Workspace | Continuous 5-section `<fieldset>` intake form with live office & visibility preview (desktop sticky aside + inline mobile review), 5 MiB client check, confirmation panel with reference & duplicate link. |
| `/my-reports` | `MyReports` | `roles={["citizen"]}` | Workspace | Personalized welcome banner with saved study profile badge, 4 exact account-wide KPI stats, owned case history (20/page), resolution progress `<progress>` bar, `#notifications` panel with mark-read, community highlights, collapsible `StudyProfile` editor. |
| `/dashboard` | `Dashboard` *(lazy-loaded)* | `roles={["staff", "admin"]}` | Workspace | Role-adapted header (orange-accent staff vs. navy admin), 4 KPI stats, Recharts 14-day `LineChart` & horizontal `BarChart`s (each paired with accessible `<details>` data tables), department performance table & recent activity list (admin), status distribution bar, searchable/filterable case queue with overdue badges. |
| `/administration` | `Administration` | `roles={["admin"]}` | Workspace | Create/rename campus departments (showing `Handles restricted complaints` badge), staff directory with inline department reassignment, and native `<dialog>` modal for creating new staff accounts. |
| `/administration/governance` | `Governance` | `roles={["admin"]}` | Workspace | Tabbed URL-driven governance workspace (`?view=students` vs. `?view=comments`): searchable student directory with suspend/restore confirmation modal, and published/hidden comment moderation queue with hide/restore confirmation modal. |
| `*` | `NotFound` | Public | Public or Workspace | Actionable recovery panel linking back to `/` and `/reports`. |

#### Session State & HTTP Client (`AuthContext.jsx`, `api/client.js`)
- `client` (`axios.create`) uses `baseURL: import.meta.env.VITE_API_URL || ""`, `withCredentials: true`, and default header `X-CampusVoice-Request: 1` on every request.
- `AuthProvider` removes any stale upstream `localStorage.getItem("civictrack_token")` on mount, calls `GET /api/auth/me` with `AbortController` cleanup, and exposes `{ user, loading, login, register, logout, updateStudyProfile }`.
- `Shell` (`Navbar.jsx`) defers rendering protected workspace views until `loading` completes (`if (loading && !publicEntry) return <main><Loading>Checking your session…</Loading></main>`), preventing guest-to-workspace layout flicker on reload.
- Reusable UI components (`components/UI.jsx`, `Badge.jsx`, `Brand.jsx`, `AuthFrame.jsx`, `CommunityDiscussion.jsx`, `StudyFields.jsx`, `StudyProfile.jsx`, `Footer.jsx`) enforce consistent semantics, loading states (`role="status"`), alerts (`role="alert"`), and server-driven action visibility.

#### Design System Tokens & Accessibility Implementation (`frontend/src/index.css`, `tailwind.config.js`)
- **SWSC Institutional Palette:** Primary Navy `#10294D`, Deep Navy `#0B203D`, Action Blue `#174B96` (hover `#103B7B`, soft `#EAF1FC`), Accent Orange `#F68A43` (hover `#FFA46C`, ink `#9C4214`, soft `#FFF0E5`), Canvas `#F3F6FA`, Surface `#FFFFFF`, Ink `#142741`, Muted `#4F627A`, Line `#DCE5EF`, Control Border `#71849D`, Green `#215C46` / `#E7F5EE`, Red `#9B3038` / `#FCECEF`, Focus Blue `#1460BE`.
- **Typography & Spacing:** Offline system stack (`"Aptos", "Segoe UI", system-ui, sans-serif`) for UI and `ui-monospace, "Cascadia Code", Consolas, monospace` for reference codes; `4 px` spacing grid; `8 px` control radius / `14 px` panel radius; `44 px` minimum button/input height.
- **Responsive Breakpoints:** `1240 px`, `1024 px` (sidebar → mobile `<dialog>` drawer), `900 px`, `768 px`, `480 px`, and `380 px`.
- **Accessibility Features:** Skip link (`Skip to content`), visible `:focus-visible` outlines (`3 px` Focus Blue on light surfaces, Accent Orange on dark navy surfaces), native `<dialog>` modals with backdrop click & Escape dismissal and focus return, `aria-pressed` on vote/password toggles, `aria-current="page"` on active navigation & pagination, `aria-live="polite"` on result/vote counters, `prefers-reduced-motion` media query, keyboard-scrollable table regions (`tabIndex={0}` + `role="region"`), and Recharts `accessibilityLayer` paired with expandable HTML `<table>` views.

### 7.3 Visual Assets Manifest

Complete inventory of all 45 image assets in the repository (`32` after-redesign screenshots, `7` before-redesign screenshots, `2` active frontend assets, and `4` unused starter assets). All screenshots were captured from the live running application using synthetic demo data.

#### A. Primary Redesigned Application Screenshots (`documentation/ui-redesign/after/` — 32 Files)

| File Path | Size | Depicts | Suggested Report Chapter | Ready-to-Use Academic Figure Caption |
| :--- | :---: | :--- | :--- | :--- |
| `documentation/ui-redesign/after/landing.png` | 590.3 KB | Desktop (`1440 px`) institutional landing page with SWSC hero, quick-journey links, confidentiality card, and community highlights. | Ch. 1 / Ch. 6 | *Figure X.1: CampusVoice – SWSC institutional landing page showcasing student portal navigation, confidentiality overview, and Wilson-ranked community highlights.* |
| `documentation/ui-redesign/after/landing-mobile.png` | 217.5 KB | Mobile (`390 px`) responsive landing page layout. | Ch. 6 / Ch. 8 | *Figure X.2: Mobile responsive landing page at 390 px viewport width with stacked hero and zero horizontal overflow.* |
| `documentation/ui-redesign/after/about.png` | 92.3 KB | "How CampusVoice works" page detailing filing steps, privacy separation (`#privacy`), and the three backend algorithms. | Ch. 1 / Ch. 5 | *Figure X.3: Public methodology and privacy overview page explaining automatic routing, duplicate review, and Wilson score ranking.* |
| `documentation/ui-redesign/after/login.png` | 382.7 KB | Desktop login screen inside two-column editorial `AuthFrame`. | Ch. 6 / Ch. 7 | *Figure X.4: CampusVoice authentication screen supporting student, department staff, and administrator sign-in.* |
| `documentation/ui-redesign/after/login-error.png` | 40.4 KB | Login alert state displaying generic `"Incorrect email or password"` error (`role="alert"`). | Ch. 7 / Ch. 8 | *Figure X.5: Authentication error handling displaying a non-enumerating credential alert on failed login.* |
| `documentation/ui-redesign/after/registration.png` | 382.0 KB | Student account creation form with bcrypt 10–72 byte password guidance. | Ch. 6 | *Figure X.6: Student self-registration form enforcing password bounds and server-assigned `citizen` role.* |
| `documentation/ui-redesign/after/registration-study-profile.png` | 403.8 KB | Registration screen with expanded optional SWSC study profile fields (`BCA`/`BBM`/`BBS`/`BSW`, semester, year). | Ch. 6 | *Figure X.7: Student registration screen with optional private study profile disclosure expanded.* |
| `documentation/ui-redesign/after/student.png` | 161.7 KB | Desktop student workspace (`/my-reports`) showing welcome banner, 4 account KPI stats, filed complaints, resolution progress, notifications, and study profile. | Ch. 6 | *Figure X.8: Authenticated student workspace showing ownership-scoped complaint history, resolution progress, and in-app notifications.* |
| `documentation/ui-redesign/after/student-mobile.png` | 50.4 KB | Mobile (`390 px`) student workspace layout. | Ch. 8 | *Figure X.9: Student workspace rendered at 390 px mobile viewport width confirming responsive grid stacking.* |
| `documentation/ui-redesign/after/persistent-study-profile.png` | 57.1 KB | Student workspace showing saved study profile badge (`BCA · Semester 4 · Year 2`) and `"Study profile saved."` confirmation. | Ch. 6 / Ch. 8 | *Figure X.10: Persistent student study profile saved to SQLite `study_profiles` and displayed privately in the student workspace.* |
| `documentation/ui-redesign/after/mobile-navigation.png` | 20.7 KB | Native `<dialog>` mobile navigation drawer open on narrow viewport. | Ch. 6 / Ch. 8 | *Figure X.11: Accessible native modal navigation drawer on viewports below 1024 px with keyboard Escape dismissal.* |
| `documentation/ui-redesign/after/submission.png` | 107.9 KB | Desktop 5-section grievance intake form (`/submit`) with sticky office/visibility preview sidebar. | Ch. 6 | *Figure X.12: Structured five-section student grievance submission form with live department routing and privacy preview.* |
| `documentation/ui-redesign/after/submission-mobile.png` | 37.9 KB | Mobile (`390 px`) submission form with inline review summary. | Ch. 8 | *Figure X.13: Mobile grievance submission layout with inline assignment and visibility summary.* |
| `documentation/ui-redesign/after/community.png` | 106.1 KB | Authenticated student community feed (`/reports`) with search, 4 filter dropdowns, Wilson sort, comment counts, and active inline `VoteRail`. | Ch. 5 / Ch. 6 | *Figure X.14: Authenticated community feed displaying multi-criteria filters, inline up/down voting controls, comment counts, and Wilson scores.* |
| `documentation/ui-redesign/after/community-guest.png` | 90.9 KB | Unauthenticated guest community feed with disabled vote rail and "Log in to vote" guidance. | Ch. 6 | *Figure X.15: Public guest view of the community feed showing read-only access and login prompt for voting.* |
| `documentation/ui-redesign/after/community-loading.png` | 38.8 KB | Controlled loading state (`role="status"`) on community feed during intercepted API fetch. | Ch. 8 | *Figure X.16: Verified asynchronous loading state feedback on the community feed.* |
| `documentation/ui-redesign/after/community-error.png` | 39.8 KB | Controlled `503` service-unavailable error banner (`role="alert"`) on community feed. | Ch. 8 | *Figure X.17: Verified error recovery state when the backend complaints feed returns HTTP 503.* |
| `documentation/ui-redesign/after/public-case.png` | 73.6 KB | Guest view of public complaint detail showing summary, priority bar, and hidden official timeline notice. | Ch. 6 / Ch. 7 | *Figure X.18: Public complaint detail view demonstrating separation of public case summary from restricted official timeline notes.* |
| `documentation/ui-redesign/after/student-case.png` | 107.2 KB | Owner view of complaint detail showing authorized timeline, edit/withdraw controls, and community discussion. | Ch. 6 | *Figure X.19: Student owner detail view displaying authorized chronological timeline and pending self-service actions.* |
| `documentation/ui-redesign/after/public-student-discussion.png` | 72.9 KB | Public student discussion panel with anonymous owner posting as `"Anonymous student"` and live comment count badge. | Ch. 6 / Ch. 7 | *Figure X.20: Public student discussion section enforcing anonymous display for an anonymous grievance owner.* |
| `documentation/ui-redesign/after/staff.png` | 134.8 KB | Desktop Department Officer dashboard (`/dashboard`) showing department KPIs, prioritized queue, Recharts trend/priority charts, and status breakdown. | Ch. 6 | *Figure X.21: Department staff dashboard scoped to Facilities showing prioritized queue, overdue indicators, and public-only analytics.* |
| `documentation/ui-redesign/after/staff-mobile.png` | 46.1 KB | Mobile (`390 px`) Department Officer dashboard. | Ch. 8 | *Figure X.22: Department staff dashboard at 390 px width with responsive charts and horizontally scrollable queue region.* |
| `documentation/ui-redesign/after/staff-case.png` | 100.3 KB | Staff view of complaint detail with official response composer, valid transition buttons (`Mark acknowledged`, `Mark rejected`), and timeline. | Ch. 6 | *Figure X.23: Department staff case handling interface exposing server-gated lifecycle transitions and official response tools.* |
| `documentation/ui-redesign/after/administrator.png` | 244.6 KB | Desktop Administrator dashboard (`/dashboard`) with college-wide KPIs, 14-day trend, priority & category charts, department performance table, recent activity, and global queue. | Ch. 6 | *Figure X.24: Administrator analytics dashboard showing college-wide 14-day UTC trends, department resolution metrics, and global case queue.* |
| `documentation/ui-redesign/after/administrator-mobile.png` | 41.7 KB | Mobile (`390 px`) Administrator dashboard. | Ch. 8 | *Figure X.25: Administrator dashboard responsive layout at 390 px mobile width.* |
| `documentation/ui-redesign/after/admin-case.png` | 115.4 KB | Administrator complaint detail showing department reassignment selector alongside lifecycle actions and timeline. | Ch. 6 | *Figure X.26: Administrator case detail interface supporting privacy-compatible department reassignment.* |
| `documentation/ui-redesign/after/administration.png` | 91.6 KB | Departments & staff directory page (`/administration`) showing office creation/renaming and staff assignment rows. | Ch. 6 | *Figure X.27: Administrator department and staff directory managing stable office IDs and staff queue assignments.* |
| `documentation/ui-redesign/after/staff-dialog.png` | 88.9 KB | Native `<dialog>` modal for provisioning a new staff account inside `/administration`. | Ch. 6 | *Figure X.28: Accessible modal dialog for administrator staff account provisioning.* |
| `documentation/ui-redesign/after/student-accounts.png` | 107.9 KB | Governance student directory (`/administration/governance`) showing search bar and active/suspended access status badges. | Ch. 7 | *Figure X.29: Administrator student access directory omitting private study profiles while providing access controls.* |
| `documentation/ui-redesign/after/student-account-moderation.png` | 67.4 KB | Governance student directory after suspending a student account (`Suspended` badge and `Restore access` button). | Ch. 7 / Ch. 8 | *Figure X.30: Suspended student account state following administrator revocation of active sessions via `session_version`.* |
| `documentation/ui-redesign/after/community-moderation.png` | 87.4 KB | Governance comment moderation queue (`/administration/governance?view=comments`) showing published comments and visibility filter. | Ch. 7 | *Figure X.31: Administrator comment moderation queue listing published community comments with hide controls.* |
| `documentation/ui-redesign/after/comment-moderation.png` | 67.9 KB | Governance hidden comments queue showing moderation timestamp and `Restore comment` action. | Ch. 7 / Ch. 8 | *Figure X.32: Hidden comment moderation view recording review timestamp and supporting non-destructive restoration.* |

#### B. Before-Redesign Comparison Screenshots (`documentation/ui-redesign/before/` — 7 Files)
| File Path | Size | Depicts | Suggested Report Chapter | Ready-to-Use Academic Figure Caption |
| :--- | :---: | :--- | :--- | :--- |
| `documentation/ui-redesign/before/landing.png` | 90.8 KB | Pre-redesign landing page for visual evolution comparison. | Ch. 6 / Appendix | *Figure A.1: Pre-redesign landing page baseline prior to SWSC institutional styling.* |
| `documentation/ui-redesign/before/login.png` | 35.1 KB | Pre-redesign login form. | Ch. 6 / Appendix | *Figure A.2: Pre-redesign login interface prior to editorial two-column layout.* |
| `documentation/ui-redesign/before/student.png` | 61.4 KB | Pre-redesign My Complaints screen. | Ch. 6 / Appendix | *Figure A.3: Pre-redesign student complaints screen prior to workspace overview and study profile.* |
| `documentation/ui-redesign/before/student-mobile.png` | 40.0 KB | Pre-redesign mobile student screen. | Ch. 6 / Appendix | *Figure A.4: Pre-redesign mobile student layout comparison baseline.* |
| `documentation/ui-redesign/before/community.png` | 36.8 KB | Pre-redesign community list without inline vote rail or comment counts. | Ch. 6 / Appendix | *Figure A.5: Pre-redesign community feed prior to inline voting rail and discussion counts.* |
| `documentation/ui-redesign/before/submission.png` | 68.4 KB | Pre-redesign submission form. | Ch. 6 / Appendix | *Figure A.6: Pre-redesign complaint intake form prior to structured five-section layout.* |
| `documentation/ui-redesign/before/administrator.png` | 59.4 KB | Pre-redesign administrator dashboard. | Ch. 6 / Appendix | *Figure A.7: Pre-redesign administrator dashboard prior to accessible chart tables and governance controls.* |

#### C. Frontend Application Static Image Assets (`frontend/`)
| File Path | Size | Status | Usage & Attribution |
| :--- | :---: | :--- | :--- |
| `frontend/src/assets/campus-community.webp` | 176.43 KiB (`180.66 kB`) | **Active** | Bespoke `1130 × 848` AI-generated fictional Kathmandu campus scene used on `Home.jsx` hero and `AuthFrame.jsx` (prompt recorded in `UI_REDESIGN_REPORT.md`). |
| `frontend/public/favicon.svg` | 0.36 KiB | **Active** | Browser tab icon linked from `frontend/index.html`. |
| `frontend/public/icons.svg`, `frontend/src/assets/hero.png`, `frontend/src/assets/react.svg`, `frontend/src/assets/vite.svg` | 4.03–12.75 KiB | **Unused** | Inherited Vite starter assets retained in repository; not imported by application code. |

---

## 8. Security, Privacy & Governance Controls

Every control below is directly verified in `backend/app/auth.py`, `backend/app/main.py`, `backend/app/schemas.py`, `backend/app/routers/auth_router.py`, `backend/app/routers/complaints_router.py`, and `backend/app/routers/admin_router.py`.

### 8.1 Password Hashing & Credential Hygiene
- **Adaptive Hashing:** `CryptContext(schemes=["bcrypt"], bcrypt__rounds=12, deprecated="auto")` with pinned `bcrypt 4.0.1` (`passlib 1.7.4`). Verified in `test_workflows.py` that stored digests begin with `$2b$12$` and never contain plaintext passwords.
- **Input Bounds:** Registration requires `10–72` characters (`UserCreate`); both login and registration validate `len(password.encode("utf-8")) <= 72` and reject NUL bytes (`"\0"`) to respect bcrypt's 72-byte truncation ceiling without silent truncation.
- **Blocked Legacy Credentials:** `auth_router.py:9-12, 30` explicitly rejects migrated upstream default credentials (`admin@civictrack.gov` / `admin123` and `staff@civictrack.gov` / `staff123`) even if present in an upgraded legacy database.
- **Non-Enumerating Errors & Scrubbed Validation:** Failed logins uniformly return `401 "Incorrect email or password"`. The custom `RequestValidationError` handler in `main.py:48-52` strips Pydantic's `input` field so rejected passwords or multi-byte secrets are never echoed back in `422` response bodies.

### 8.2 JWT Sessions, HttpOnly Cookies & CSRF Defense
- **HS256 Token Contract:** `create_access_token` signs `{"sub": str(user_id), "iss": "CampusVoice", "iat": now, "exp": now + 120m, "ver": session_version}` with `HS256`. Decoding strictly requires `algorithms=["HS256"]`, `issuer="CampusVoice"`, `require_exp=True`, `require_sub=True`, and integer `0 < user_id < 2^63`.
- **Signing Key Safety:** If `CAMPUSVOICE_JWT_SECRET` is supplied in the environment, startup enforces `>= 32` UTF-8 bytes (raising `RuntimeError` otherwise). When unset, `secrets.token_urlsafe(48)` generates an ephemeral per-process secret so no secret is ever hardcoded in source.
- **Browser Cookie Attributes:** `set_session` delivers the JWT in cookie `campusvoice_session` with `httponly=True`, `samesite="strict"`, `path="/api"`, `max_age=7200`, and `secure=True` when `CAMPUSVOICE_SECURE_COOKIE=1`. JavaScript cannot read the token, eliminating direct XSS token exfiltration (`AuthContext.jsx` also purges any legacy `localStorage` token).
- **CSRF Mitigation on Cookie Writes:** For any cookie-authenticated non-safe HTTP method (`POST`, `PUT`, `PATCH`, `DELETE`, including `POST /api/auth/logout`), `get_current_user` and `logout` require `X-CampusVoice-Request: 1`, returning `403` if absent. Combined with `SameSite=Strict` and explicit CORS origin allowlisting (`CAMPUSVOICE_ORIGINS`, ignoring `"*"`), cross-site state-changing requests are blocked.

### 8.3 Instant Session Revocation (`session_version`) & Transactional Re-Checks
- On every authenticated request, `get_current_user` reloads `models.User` from SQLite and verifies both `user.is_active == True` and `user.session_version == payload.get("ver", 0)`.
- When an administrator suspends or reinstates a student via `PATCH /api/admin/students/{id}/access`, `student.session_version += 1` executes inside `BEGIN IMMEDIATE`. Every previously issued cookie or copied bearer token for that student is invalidated on the very next request (`401`), even after reinstatement (forcing a fresh login).
- Student write endpoints additionally invoke `require_unchanged_session(db, user)` *after* acquiring `BEGIN IMMEDIATE`, closing TOCTOU race windows between initial auth dependency evaluation and database mutation.

### 8.4 Strict Visibility Isolation & `404` Concealment
- **Restricted & Withdrawn Non-Disclosure:** `get_case` raises `HTTP 404 "Complaint not found"` whenever a complaint is `is_restricted` or `status == withdrawn` and the caller is neither the owner nor an authorized handler (assigned restricted-department officer or administrator).
- **Indirect Leak Prevention:** `utils.public_complaints` filters `is_restricted.is_(False)` and `status != withdrawn` across: `GET /api/complaints` (listing/search), `GET /api/complaints/vote-state`, `find_possible_duplicate`, `GET/POST /api/complaints/{id}/discussion`, `GET /api/analytics/public`, `GET /api/analytics`, and `GET/PATCH /api/admin/comments`.
- **Owner & Private Field Protection:** Unauthorized `PATCH`/`DELETE` on another student's complaint, unauthorized `PATCH /api/notifications/{id}`, and unauthorized attachment downloads return `404`. `study_profiles` are returned only in `GET /api/auth/me` for the signed-in account and excluded from `StudentDirectoryEntry`. Public discussions strip `author_id` and force `"Anonymous student"` whenever the owner of an anonymous complaint comments.

### 8.5 Private Attachment Security Pipeline
1. **No Static Mount:** `UPLOAD_DIR` is never mounted via FastAPI `StaticFiles`.
2. **Pre-Parse Request Ceiling (`main.py:34-39`):** `POST /api/complaints` requires a numeric `Content-Length` (`411` if missing/invalid) not exceeding `5 MiB + 64 KiB` (`5,308,416 bytes`, `413` if exceeded).
3. **File Size & Magic-Byte Validation (`complaints_router.py:131-170`):** Reads at most `5 MiB + 1` bytes (`413` if `> 5,242,880 bytes`); inspects leading magic bytes (`\x89PNG\r\n\x1a\n` → `.png`, `\xff\xd8\xff` → `.jpg`) and verifies exact agreement with declared `image.content_type` (`image/png` or `image/jpeg`, `415` otherwise).
4. **Safe Storage & Download (`complaints_router.py:364-380`):** Generates a 32-hex UUID filename (`{uuid4().hex}{ext}`), writes exclusively (`"xb"`), and serves downloads only to owner/handler after re-validating filename regex (`[a-f0-9]{32}\.(?:png|jpe?g)`), non-symlink status, and 8-byte image signature, using `media_type="application/octet-stream"` so browsers download rather than execute content inline.

### 8.6 Network, CORS & Response Header Hygiene
- **Loopback Defaults:** `start.py` binds FastAPI (`127.0.0.1:8000`) and Vite (`127.0.0.1:5173`) to loopback only; `docker-compose.yml` binds host ports to `127.0.0.1`.
- **HTTP Headers (`main.py:41-44`):** Every response includes `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`; all `/api/*` responses include `Cache-Control: no-store`.
- **Explicit CORS (`main.py:22-29`):** Permits only explicitly listed origins in `CAMPUSVOICE_ORIGINS` (default `http://localhost:5173,http://127.0.0.1:5173`), filtering out wildcard `"*"`, with methods limited to `GET, POST, PATCH, PUT, DELETE` and headers to `Authorization, Content-Type, X-CampusVoice-Request`.
- **Log Hygiene:** `start.py`, `Dockerfile`, and `test_workflows.py` launch Uvicorn with `--no-access-log`; SQLAlchemy runs with `hide_parameters=True`.

---

## 9. Testing, Verification & Experimental Results

### 9.1 Verification Summary Ledger

> **Verification Honesty Note:** Checks marked **Live-verified (this session)** were freshly executed on the current repository state during generation of this specification. Browser E2E runs (`browser-smoke.mjs`, `ui-redesign.mjs`, `governance-smoke.mjs`) and Bash/launcher runs marked **Recorded in repository ledger** were verified during project finalization on December 4, 2026 (`documentation/TESTING_AND_VERIFICATION.md` and `documentation/UI_REDESIGN_REPORT.md`) and were not re-launched against a live browser in this documentation pass.

| Suite / Check | Scope & Exact Cases Covered | Result & Metrics | Verification Basis |
| :--- | :--- | :--- | :--- |
| **Backend `unittest` (`tests/test_workflows.py` + `tests/test_migration.py`)** | **12 tests** (10 live-HTTP against real Uvicorn subprocess + 2 SQLite additive migration tests) — detailed below. | **12 / 12 PASS (`OK`)** in `24.499 s` (prior recorded run: `26.528 s`). Exit `0`. | **Live-verified (this session)** |
| **Algorithm Benchmark (`backend/evaluate_algorithms.py`)** | 18 priority fixtures, 16 labeled duplicate pairs across 3 thresholds (`0.55`, `0.68`, `0.78`), 10 Wilson distributions. | Priority **18/18**, Wilson **10/10** (`≤ 0.00001`), Duplicate at `0.68`: **P=0.714, R=0.625, F1=0.667**. Exit `0`. | **Live-verified (this session)** |
| **Python Dependency & Bytecode Checks (`pip check`, `compileall`)** | Checks installed `.venv` (`Python 3.12.14`) dependency graph and compiles `app`, `tests`, `evaluate_algorithms.py`, `start.py`. | `No broken requirements found.` Bytecode compile exit `0`. | **Live-verified (this session)** |
| **Frontend Static Linting (`npm run lint` / Oxlint `1.81.0`)** | 104 rules (`react`, `oxc`, `react/rules-of-hooks`, `react/only-export-components`) across **34 files**. | **0 warnings, 0 errors** in `92 ms`. Exit `0`. | **Live-verified (this session)** |
| **Frontend Production Build (`npm run build` / Vite `8.2.2`)** | Full production ESM/CSS bundling and lazy route chunk verification. | **2,482 modules** transformed in `14.12 s`. Initial JS `376.75 kB` (`115.60 kB` gzip), lazy `Dashboard` JS `400.92 kB` (`114.28 kB` gzip), CSS `37.00 kB` (`8.73 kB` gzip), WebP `180.66 kB`. Exit `0`. | **Live-verified (this session)** |
| **Playwright Core Workflow Smoke (`frontend/tests/browser-smoke.mjs`)** | Chrome headless E2E across Scenarios **A–F** (registration, login, submit, duplicate warning, vote/switch/remove, Wilson sort + page 2, staff lifecycle + official reply + owner notification read, admin dept/staff/reassign + updated analytics, restricted + anonymous + PNG attachment auth, live-wire `84/100` vote isolation) + `390 px` mobile overflow & drawer check. | **PASS** (Scenarios A–F + 390 px mobile check, `0` uncaught `pageerror`). | Recorded in repository ledger (Dec 4, 2026) |
| **Playwright Responsive, Chart & Contrast Suite (`frontend/tests/ui-redesign.mjs`)** | **16 page/role views × 7 viewport widths** (`1920`, `1440`, `1280`, `1024`, `768`, `390`, `360 px`) = **112 page/viewport checks per browser** in Chrome & Edge; skip-link & modal Escape focus restoration; nonzero Recharts widths; inline voting & filters; password toggle; `503` loading/error states; **9 WCAG contrast token pairs** (`≥ 4.5:1` text, `≥ 3:1` control). | **112/112 checks PASS** per browser (Chrome & Edge), 9/9 contrast pairs PASS, `0` `pageerror`. | Recorded in repository ledger (Dec 4, 2026) |
| **Playwright Governance E2E (`frontend/tests/governance-smoke.mjs`)** | Chrome & Edge E2E verifying registration with study profile, profile edit & persistence in second browser context, anonymous owner discussion protection, public comment counts, admin hide/restore moderation, student suspension revoking 2 active sessions (`401`), reinstatement requiring fresh login with cases preserved, and `360 px` admin overflow check. | **PASS** in Chrome & Edge (`0` `pageerror`). | Recorded in repository ledger (Dec 4, 2026) |
| **Local Launcher & Shell Syntax (`start.bat --demo`, `bash -n start.sh`)** | Windows launcher startup, demo seeding (7 accounts, 6 cases), `/api/health` through Vite proxy, and Bash syntax validation. | **PASS** (`start.bat --demo` with installed deps; `bash -n start.sh` exit `0`). | Recorded in repository ledger (Dec 4, 2026) |
| **Docker Compose & Clean Registry Audit** | `docker compose up --build`, clean PyPI/npm registry download, `npm audit` / Python vulnerability scan. | **Not verified** (Docker unavailable; PyPI/registry network blocked during original build). | Open / Unverified |

### 9.2 Detailed Breakdown of Backend Automated Tests (`12 / 12` Live-Verified)

| Test Module & Method | Verified Capabilities & Security/Integrity Invariants |
| :--- | :--- |
| `test_migration.py :: test_additive_upgrade_preserves_archive_and_relations` | Builds a raw legacy CivicTrack SQLite DB (`legacy_schema.sql`), inserts legacy user/officer/category/complaint/update/IP-upvote rows, runs `initialize_database()` twice (idempotence), verifies `PRAGMA user_version == 2`, `PRAGMA foreign_key_check == []`, backfilled department FK, anonymous redaction, archived `upvotes` preserved, and 7 total categories (`1` legacy + `6` SWSC). |
| `test_migration.py :: test_version_one_upgrade_preserves_demo_votes_and_departments` | Simulates a CampusVoice `v1` DB (dropping v2 tables/columns, renaming `Facilities` → `Legacy Facilities`, setting `user_version = 1`), runs `initialize_database()` twice, verifies `user_version == 2`, `foreign_key_check == []`, preserved accounts/votes/renamed department, and `is_active = 1, session_version = 0` defaults. |
| `test_workflows.py :: test_a_registration_login_ownership_and_restart` | Rejects `role="admin"` escalation (`422`), registers student (`201`), rejects case-insensitive duplicate email (`409`), rejects bad password (`401`), files anonymous complaint (`SWSC-YYMM-XXXXXXXXXXXX`, auto-routed to `Facilities`), enforces same-name account isolation on `/mine`, restarts Uvicorn + verifies `--demo` skips populated DB + verifies full SQLite persistence. |
| `test_workflows.py :: test_b_vote_switch_remove_duplicate_prevention_and_ranking` | Blocks guest (`401`), self-vote (`403`), and boolean `True` (`422`); tests upvote, **3 concurrent threaded `PUT` requests** confirming single row, vote switch (`+1 → -1`), survival across Uvicorn restart, idempotent `DELETE`, SQLite single-row count, cross-page SQL Wilson pagination, and identical-timestamp/identical-score `id DESC` tie-breaking. |
| `test_workflows.py :: test_c_department_resolution_timeline_and_notifications` | Verifies staff queue inclusion, denies unrelated IT officer & student owner (`403`), blocks skipping states `pending → resolved` (`409`) and reopening resolved (`409`), walks `acknowledged → in_progress → official comment → resolved`, confirms `resolved_at`, verifies public viewer sees empty `updates[]`, checks 4 owner notifications and `404` on cross-student mark-read. |
| `test_workflows.py :: test_d_admin_departments_staff_and_analytics` | Blocks student analytics/admin calls (`403`), creates & renames department (`Learning Access` → `Learning Services`), rejects `NOCASE` duplicate (`409`), creates staff (confirming no `hashed_password` leak) and reassigns staff, blocks non-admin reassignment (`403`) and public→restricted reassignment (`409`), reassigns case preserving `priority_score`, confirms updated analytics & queue search. |
| `test_workflows.py :: test_e_restricted_visibility_attachment_and_no_indirect_leaks` | Files anonymous restricted case with 1×1 PNG, verifies routing to `Student Support`, confirms `0` search results, verifies `404` (or `401` guest attachment) for outsiders & ordinary staff, confirms owner/support/admin PNG download, blocks restricted→public reassignment (`409`), verifies zero impact on analytics & duplicate detection, tests `/vote-state` filtering, confirms forced restriction on `Student Welfare`, rejects invalid PNG (`415`) and `> 5 MiB` upload (`413`). |
| `test_workflows.py :: test_f_priority_duplicate_and_vote_isolation` | Verifies Library missing chair scores `18 (low)` and Campus Safety live wire scores `84 (critical)`, confirms upvoting low case and downvoting live-wire case leave `priority_score` unchanged, and verifies identical follow-up reports `possible_duplicate_of` with `100.0%` similarity. |
| `test_workflows.py :: test_input_validation_cookie_cors_and_database_constraints` | Verifies `HttpOnly` & `SameSite=strict` cookie flags, cookie `/me` auth, missing-header logout `403` vs. `X-CampusVoice-Request: 1` `204`, expired (`-3h`) and invalid JWT `401`, CORS preflight allow (`200`) vs. deny (`400`), 40-char UTF-8 (`80`-byte) password `422` without echoing secret, SQLite `foreign_key_check`, `CHECK (value IN (-1, 1))`, FK violation `IntegrityError`, and `$2b$12$` digest prefix. |
| `test_workflows.py :: test_pending_owner_edit_and_withdraw` | Blocks non-owner edit/withdraw (`404`), edits pending 0-vote case preserving reference code, blocks edit (`409`) once another student casts a vote, withdraws pending case (`204`), verifies owner still sees `withdrawn` status while public detail (`404`) and search (`total == 0`) hide it. |
| `test_workflows.py :: test_public_discussion_and_moderation` | Blocks guest (`401`), staff (`403`), blank (`422`), and extra `author_id` (`422`); enforces `"Anonymous student"` for anonymous case owner even with `is_anonymous=False`; verifies `comment_count` & separation from private staff `updates[]`; hides comment as admin (`comment_count` drops, survives API restart), restores comment, confirms `404` discussion on restricted case, and `409` read-only discussion after resolution. |
| `test_workflows.py :: test_study_profile_and_student_access_lifecycle` | Rejects boolean `semester: True` (`422`), registers with study profile, updates via `PUT /api/auth/study-profile` (blocking extra `user_id` & staff `403`), confirms admin student directory omits `study_profile` & `session_version`, blocks suspending staff via student endpoint (`404`), suspends student revoking token (`401` on `/me`, `/login`, `/discussion`, persists across restart), reinstates student keeping old token invalid (`401`), logs in freshly preserving study profile & case history, and clears study profile via `{}`. |

### 9.3 Exact Reproduction Commands

#### 1. Local Demo Launch (Windows PowerShell / Linux & macOS Bash)
```powershell
# Windows (PowerShell) — isolated temporary database with synthetic demo fixtures
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
.\start.bat --demo
```
```bash
# Linux / macOS (Bash)
export CAMPUSVOICE_DATA_DIR="$(mktemp -d /tmp/campusvoice-demo-XXXXXX)"
bash start.sh --demo
```
*(Omit `--demo` to start with an empty user/complaint database and initialized SWSC department/category catalog only. Provision an interactive admin with `backend/.venv/Scripts/python.exe -m app.seed --admin admin@swsc.edu.np` from `backend/`.)*

#### 2. Backend Tests, Bytecode Check & Algorithm Benchmark
```powershell
Push-Location backend
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m compileall -q app tests evaluate_algorithms.py ..\start.py
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe evaluate_algorithms.py
Pop-Location
```

#### 3. Frontend Lint, Production Build & Playwright E2E Suites
```powershell
Push-Location frontend
npm run lint
npm run build

# With demo server running on http://127.0.0.1:5173 (isolated CAMPUSVOICE_DATA_DIR)
# Optional: $env:CAMPUSVOICE_PLAYWRIGHT = "C:\path\to\playwright\index.mjs"
# Optional: $env:CAMPUSVOICE_BROWSER_CHANNEL = "msedge"
node tests/browser-smoke.mjs
node tests/ui-redesign.mjs
node tests/governance-smoke.mjs
Pop-Location
```

---

## 10. Deployment, Limitations & Future Work

### 10.1 Environment Variable Reference

| Variable | Scope | Default Value | Exact Behavior Verified in Code |
| :--- | :--- | :--- | :--- |
| `CAMPUSVOICE_DATA_DIR` | Backend (`database.py`) | Falls back to `CIVICTRACK_DATA_DIR`, then `backend/app` | Directory storing `civictrack.db` and private `uploads/`. Resolved to absolute path. |
| `CAMPUSVOICE_JWT_SECRET` | Backend (`auth.py`) | Unset → random `secrets.token_urlsafe(48)` per process | Optional HS256 signing key. **Must be `≥ 32` UTF-8 bytes if set** (setting an empty or short string raises `RuntimeError` at startup). Required for sessions to survive API restarts. |
| `CAMPUSVOICE_SECURE_COOKIE` | Backend (`auth.py`) | Unset (`False`) | Set to `"1"` for HTTPS deployments to attach the `Secure` attribute to `campusvoice_session`. |
| `CAMPUSVOICE_ORIGINS` | Backend (`main.py`) | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated explicit CORS origin allowlist; wildcard `"*"` entries are silently ignored. |
| `CAMPUSVOICE_API_TARGET` | Frontend (`vite.config.js`) | `http://127.0.0.1:8000` | Upstream API target for Vite's `/api` dev and preview proxy. |
| `VITE_API_URL` | Frontend build (`client.js`, `.env`) | `""` (empty, same-origin `/api`) | Optional cross-origin API base URL embedded at build time (requires matching CORS and cookie settings). |
| `CAMPUSVOICE_PLAYWRIGHT` / `CAMPUSVOICE_BROWSER_CHANNEL` / `CAMPUSVOICE_UI_URL` / `CAMPUSVOICE_SCREEN_DIR` | Test scripts (`frontend/tests/*.mjs`) | `"playwright"` / `"chrome"` / `"http://127.0.0.1:5173"` / unset | Optional overrides for Playwright module location, Chromium channel (`chrome` or `msedge`), target URL, and screenshot capture directory. |

### 10.2 Supervised Local Launcher (`start.py`) & Optional Docker Compose

- **Supervised Local Launcher (`start.py`, wrapped by `start.bat` and `start.sh`):**
  1. Verifies Python `3.12` and Node.js `>= 22.12`.
  2. Probes loopback ports `8000` and `5173` (`SO_EXCLUSIVEADDRUSE` on Windows) to fail fast on conflicts.
  3. Provisions `backend/.venv` if missing, verifies installed packages match `backend/requirements.txt` pins (installing if mismatched), runs `pip check`, and compares `frontend/node_modules/*` versions against `frontend/package-lock.json` (running `npm ci` if mismatched).
  4. Runs `python -m app.seed --demo` only when `--demo` is passed.
  5. Spawns Uvicorn (`127.0.0.1:8000`, `--no-access-log`) and waits up to 20 seconds for `200` on `/api/health`, then spawns Vite (`127.0.0.1:5173`, `--strictPort`) and waits for `200`.
  6. Supervises both child processes and cleanly terminates (falling back to `kill` after 5 s) in reverse order upon `Ctrl+C` or crash.
- **Docker Compose (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`):**
  - `backend` service (`python:3.12-slim`) mounts named volume `backend_data` at `/app/app` (`CAMPUSVOICE_DATA_DIR=/app/app`) and exposes `127.0.0.1:8000:8000`.
  - `frontend` service builds the React SPA in `node:22-alpine` (`npm ci && npm run build`) and serves `dist/` via `nginx:alpine` on `127.0.0.1:5173:80`, proxying `/api/` to `http://backend:8000` with `client_max_body_size 6m`.
  - **Explicit Unverified Status:** Docker runtime was unavailable in the Windows build environment; Docker Compose files were syntax-reviewed only and **have not been verified end-to-end via `docker compose up --build`**.

### 10.3 Known Prototype Limitations & Security Advisories

1. **Identity & Account Governance:** Self-registration performs no SWSC enrollment verification, institutional email domain restriction, SSO/OAuth2 integration, email verification, password reset, MFA, or anti-Sybil/mass-registration controls.
2. **Session & Traffic Hardening:** No refresh-token rotation, no Redis/database token blocklist for ordinary logout (copied bearer tokens remain valid for up to 2 hours unless an admin toggles student access), and no distributed rate limiting or brute-force lockout on `/api/auth/login` or `/api/auth/register`.
3. **Storage & File Security:** Local SQLite (`civictrack.db`) and `uploads/` rely solely on host OS filesystem permissions without application-level encryption at rest, automated backups, retention/deletion workflows, EXIF metadata stripping, or antivirus/malware scanning. SQLite's single-writer lock (`BEGIN IMMEDIATE`) suits local/small-campus concurrency but limits high-throughput horizontal scaling.
4. **Published Dependency Security Advisories (Open):**
   - `starlette 0.38.6` (via `fastapi 0.115.0`) — Denial-of-service multipart advisory ([`GHSA-f96h-pmfr-66vw`](https://github.com/advisories/GHSA-f96h-pmfr-66vw)).
   - `python-multipart 0.0.9` — Multipart parsing DoS advisory ([`GHSA-pp6c-gr5w-3c5g`](https://github.com/advisories/GHSA-pp6c-gr5w-3c5g)). *(FastAPI's `5 MiB + 64 KiB` request ceiling mitigates large-body impact but does not substitute for patched parsers.)*
   - `python-jose 3.3.0` — Published advisories ([`GHSA-cjwg-qfpm-7377`](https://github.com/advisories/GHSA-cjwg-qfpm-7377), [`GHSA-6c5p-j8vq-pqhj`](https://github.com/advisories/GHSA-6c5p-j8vq-pqhj)); CampusVoice restricts decoding to symmetric `HS256` signed JWTs (so JWE and OpenSSH key paths are unexercised), but migrating to a maintained library (e.g., `PyJWT`) is recommended before production.
   - Clean PyPI/npm registry installs and automated `pip-audit` / `npm audit` scans remain to be executed in a network-enabled deployment environment.
5. **Testing & Accessibility Gaps:** Browser verification covered Chromium engines (Chrome and Edge) only; Firefox, Safari/WebKit, physical mobile devices, assistive screen readers (NVDA/JAWS/VoiceOver), and formal WCAG 2.2 AA certification were not executed.
6. **Licensing Notice Verification:** Upstream `anmolugale13/CivicTrack` README claims MIT, but no standalone `LICENSE` text exists in the upstream repository snapshot; confirmation from the upstream maintainer is needed prior to redistribution.

### 10.4 Concrete Future Enhancements for Institutional Production

| Priority | Enhancement Area | Specific Technical Upgrade Path |
| :---: | :--- | :--- |
| **P0** | **Dependency & Security Remediation** | Upgrade FastAPI/Starlette and `python-multipart` to patched releases, replace `python-jose` with `PyJWT`, remove unused `framer-motion`/`date-fns`/`clsx` frontend dependencies, and run CI `pip-audit` + `npm audit`. |
| **P0** | **Institutional Identity & Access** | Integrate SWSC institutional SSO (OAuth2 / OIDC / Microsoft Entra ID or Google Workspace for Education) or roll-number verification, add MFA for `staff`/`admin`, rate-limiting (`slowapi` or reverse-proxy), and password reset flows. |
| **P1** | **Production Database & Storage** | Migrate SQLite to PostgreSQL (preserving `wilson_score` as a PL/pgSQL immutable function and replacing `BEGIN IMMEDIATE` with row-level `SELECT ... FOR UPDATE`), move attachments to encrypted object storage (S3/MinIO) with ClamAV scanning and EXIF stripping, and enforce HTTPS (`CAMPUSVOICE_SECURE_COOKIE=1`). |
| **P1** | **Audit Logging & Active SLA Escalation** | Add an immutable `audit_logs` table recording privileged admin/staff reads and mutations; add background scheduled SLA escalation notifications (email/SMTP + supervisor escalation alerts). |
| **P2** | **Semantic Intelligence & Multilingual Support** | Evaluate hybrid duplicate detection (TF-IDF / sentence embeddings + room/location entity matching) and bilingual English + Nepali/Romanized Nepali urgency classification on a real anonymized SWSC dataset. |
| **P2** | **Accessibility & Cross-Browser Certification** | Conduct formal WCAG 2.2 AA manual + screen-reader audit, expand Playwright CI to Firefox and WebKit, and add optional CSV/PDF analytics export for college administration. |

### 10.5 Code vs. Documentation Discrepancies Ledger

During direct source-code verification, the following discrepancies between existing documentation files and the actual repository code were identified and resolved in this specification:

| # | Existing Documentation Claim | Verified Ground Truth in Source Code | Impact on Report Writer |
| :-: | :--- | :--- | :--- |
| 1 | `documentation/TECHNOLOGY_STACK.md` states *"Framer Motion on Home"* and `README.md` lists `Framer Motion 13.1` and `date-fns 4.4` in the active frontend stack. | `framer-motion`, `date-fns`, and `clsx` exist in `frontend/package.json` as inherited dependencies, **but zero files in `frontend/src/` import them**. `Home.jsx` uses pure CSS; `utils/format.js` uses native `Intl.DateTimeFormat`. | Do **not** claim Framer Motion animations or `date-fns` formatting in Chapter 6; note them transparently as inherited unused manifest entries if listing `package.json`. |
| 2 | `documentation/TESTING_AND_VERIFICATION.md` reports Oxlint scanning **23 files** and Vite transforming **2,874 modules** (`456.80 kB` initial JS / `413.82 kB` lazy dashboard). | Fresh execution on the current codebase shows Oxlint scanning **34 files** (`0` warnings/errors) and Vite transforming **2,482 modules** (`376.75 kB` initial JS / `400.92 kB` lazy dashboard — matching `UI_REDESIGN_REPORT.md`). | Cite the current verified metrics (`34` linted files, `2,482` modules, `376.75 kB` / `400.92 kB` JS chunks) in Chapter 8. |
| 3 | `README.md` lists `Oxlint 1.79` while `TECHNOLOGY_STACK.md` lists `Oxlint 1.81.0`. | `frontend/package.json` specifies `^1.79.0`, which resolves to `1.81.0` in `frontend/package-lock.json` (likewise `@vitejs/plugin-react`: `^6.1.0` → `6.1.1`; `@types/react-dom`: `^19.2.4` → `19.2.5`). | Report exact `package.json` specifiers alongside resolved lockfile versions (Section 4.1). |
| 4 | `README.md` repository tree uses `CivicTrack/` as the root folder name. | The repository root directory is `CampusVoice/`. | Use `CampusVoice/` in all directory listings. |
| 5 | Root `PROJECT_STATUS_REPORT.md` and `docs/*` report 45% completion, 5 tables, 12 endpoints, and public StaticFiles uploads. | Those files are frozen Phase-1 baseline audit snapshots of upstream CivicTrack (dated 2026-12-03), superseded by `documentation/*` and `FINAL_PROJECT_COMPLETION_REPORT.md` (10 tables, 37 endpoints, private uploads). | Cite `documentation/` and this Master Spec as authoritative; mention `docs/` only if explaining project evolution from the Phase-1 audit. |
| 6 | `documentation/API_DOCUMENTATION.md` omits `411` and `503` on `POST /api/complaints`, and does not note that `GET /api/complaints/queue` includes `withdrawn` cases when unfiltered. | `main.py:37` returns `411` if `Content-Length` is missing/non-decimal; `complaints_router.py:182` returns `503` if no restricted department exists; `complaints_router.py:293` queries all assigned statuses (and `Dashboard.jsx:11` includes `withdrawn` in the queue filter). | Use the verified 37-endpoint contract in Section 7.1. |
| 7 | `frontend/nginx.conf` sets `client_max_body_size 6m`, whereas `backend/app/main.py` sets a `5 MiB + 64 KiB` request ceiling and `complaints_router.py` enforces `5 MiB` on image bytes. | Nginx allows up to `6 MiB` so FastAPI returns structured JSON `413` responses between `5 MiB` and `6 MiB`, while Nginx rejects `> 6 MiB` payloads early. | Document both proxy (`6 MiB`) and backend (`5 MiB + 64 KiB` / `5 MiB`) bounds accurately. |

---

## 11. Report Writing Guidelines & Viva Defense Talking Points

### 11.1 Final Report Authoring Checklist

Before submitting the bound/PDF academic report for SWSC, verify every item below:

- [ ] **Title Page & Front Matter:** Replace every `[TO BE FILLED]` placeholder in Section 1.1 with verified student names, roll/symbol numbers, supervisor details, university header, and submission date.
- [ ] **Attribution & Academic Integrity Disclosure:** Include an explicit *Attribution & AI Assistance* note citing Anmol's upstream `CivicTrack` (`anmolugale13/CivicTrack`, initial commit `b2c7d80`), noting the missing standalone MIT notice file, distinguishing original SWSC contributions (Section 2.4), and disclosing AI assistance per college policy.
- [ ] **Diagrams Rendered Cleanly:** Render all 5 Mermaid diagrams from this spec as crisp vector/high-DPI figures: System Architecture (4.1), Role-Based Use Case (4.2), Complaint Lifecycle State Machine (4.3), Auth/CSRF/Visibility Guard Flow (4.4), and the 10-Table Entity-Relationship Diagram (5.2).
- [ ] **Core Technical Tables Retained:** Include the Role Permission Matrix (3.1), Pinned Technology Stack (4.1), 10-Table Data Dictionary & SWSC Catalog (5.1, 5.4), Priority Tiers/SLA & Duplicate Sensitivity/Wilson Benchmark Tables (6.1, 6.4), 37-Endpoint REST API Summary (7.1), and Verification Ledger (9.1).
- [ ] **Visual Evidence Embedded:** Embed key redesigned screenshots from `documentation/ui-redesign/after/` (minimum recommended set: `landing.png`, `student.png`, `submission.png`, `community.png`, `staff.png`, `staff-case.png`, `administrator.png`, `administration.png`, `comment-moderation.png`, `student-account-moderation.png`, plus `landing-mobile.png` / `student-mobile.png` and selected `before/` vs. `after/` comparisons in the Appendix) using the captions from Section 7.3.
- [ ] **Honest Framing of Synthetic Metrics & Limitations:** State explicitly that algorithm benchmarks (`18/18`, `F1 = 0.667`, `10/10`) come from small synthetic fixtures, that Docker Compose and clean registry audits were not run end-to-end, and that known dependency advisories and campus SSO/enrollment verification remain required before real institutional use.
- [ ] **References Formatted Consistently (IEEE or APA):** Cite FastAPI, React, SQLAlchemy, SQLite, Python `difflib.SequenceMatcher`, NIST Wilson Score Confidence Interval Handbook (`prc241`), OWASP Session/CSRF guidance, and the upstream CivicTrack repository.

### 11.2 Top 10 Viva Defense Talking Points (Architectural Trade-Offs)

1. **Why SQLite with `BEGIN IMMEDIATE` instead of PostgreSQL/MySQL?**
   - *Defense:* CampusVoice targets a zero-infrastructure local academic demonstration (`start.bat --demo`) with durable single-file persistence and simple additive migrations. Enabling `PRAGMA foreign_keys=ON` per connection enforces relational integrity, while `BEGIN IMMEDIATE` serializes write transactions upfront to eliminate lost-update races (verified with concurrent threaded vote `PUT` tests). The trade-off is single-writer concurrency, which is clean to migrate to PostgreSQL via SQLAlchemy 2.0 when scaling to multi-server institutional traffic.
2. **Why strictly isolate community votes from Weighted Priority Scoring?**
   - *Defense:* Operational urgency (e.g., a live electrical wire or gas leak) and community popularity are fundamentally different signals. Upstream CivicTrack mixed upvotes into priority; CampusVoice deliberately decouples them so hostile downvotes can never demote a safety hazard (`84/100` stays Critical under downvotes) and viral minor issues cannot crowd out emergencies in staff queues.
3. **Why use `difflib.SequenceMatcher` (threshold `0.68`) instead of machine-learning embeddings or an LLM?**
   - *Defense:* `SequenceMatcher` is 100% deterministic, zero-dependency, offline-safe, explainable during viva, and fast over the bounded 50-case recent open same-category window. Threshold sensitivity testing on 16 synthetic pairs showed `0.68` raised Precision from `0.600` (CivicTrack's `0.55`) to `0.714` while preserving peak `F1 = 0.667` by separating distinct same-device faults (`n2 = 0.6667`) from reordered duplicates (`d8 = 0.6822`). Because it is strictly advisory (never auto-merging), false negatives/positives remain safe, and semantic embeddings are cleanly documented as future work.
4. **Why return `HTTP 404` instead of `HTTP 403` for unauthorized access to restricted or withdrawn complaints?**
   - *Defense:* Returning `403 Forbidden` on `/api/complaints/{id}` or `/attachment` leaks an existence oracle—an attacker or curious student enumerating integer IDs could confirm that a confidential Student Support grievance exists. Returning `404 Not Found` makes restricted and withdrawn cases indistinguishable from nonexistent IDs for unauthorized callers, while authenticated role mismatches on known global routes (e.g., a student calling `/api/admin/departments`) still properly return `403`.
5. **Why rank the community feed with the 95% Wilson Score lower bound instead of net votes (`up - down`) or raw positive ratio (`up / total`)?**
   - *Defense:* Raw ratio ranks `1 up / 0 down` (`100%`) above `90 up / 10 down` (`90%`), while net votes ignore controversy (`55 up / 45 down` equals `10 up / 0 down`). The Wilson lower bound estimates conservative true support at 95% confidence (`z = 1.96`), ranking `90+/10-` (`0.82563`) well above `1+/0-` (`0.20654`) and `10+/10-` (`0.29929`). Registering `wilson_score` as a deterministic SQLite UDF ensures sorting and deterministic tie-breaking (`created_at DESC, id DESC`) happen in SQL before `LIMIT/OFFSET` pagination.
6. **Why separate `is_anonymous` (anonymity) from `is_restricted` (confidentiality)?**
   - *Defense:* Students frequently want a campus-wide facility issue to remain public for community voting without attaching their personal name (`is_anonymous = True, is_restricted = False`), while still tracking status updates and retaining edit/withdraw rights via internal `reporter_id`. Conversely, sensitive welfare or harassment cases require total confidentiality (`is_restricted = True`), routing exclusively to Student Support (`handles_restricted = True`) and administrators while remaining excluded from public feeds, voting, duplicate checks, and analytics.
7. **Why use `HttpOnly; SameSite=Strict` cookies plus `X-CampusVoice-Request: 1` instead of storing JWTs in `localStorage`?**
   - *Defense:* Storing JWTs in `localStorage` (as upstream CivicTrack did) allows any XSS vulnerability to steal tokens trivially. Moving browser auth to an `HttpOnly; SameSite=Strict` cookie scoped to `/api` hides the token from JavaScript, while requiring the custom `X-CampusVoice-Request: 1` header on cookie-authenticated mutations adds defense-in-depth CSRF protection (since cross-origin forms cannot set custom headers without passing the explicit CORS allowlist). Bearer tokens remain supported for API clients and automated tests.
8. **How does instant student suspension work without a Redis session store?**
   - *Defense:* Each JWT embeds a `ver` claim matching `users.session_version`. On every request (and re-checked inside `BEGIN IMMEDIATE` via `require_unchanged_session`), the backend loads `is_active` and `session_version` from SQLite. Toggling student access increments `session_version`, instantly invalidating every active cookie and bearer token across all devices with zero external infrastructure—and ensuring reinstated students must authenticate freshly while keeping their historical cases intact.
9. **Why use additive `PRAGMA user_version` (`0 → 1 → 2`) migrations instead of wiping and recreating the database?**
   - *Defense:* Upstream CivicTrack shipped destructive demo seeding that risked wiping user data on startup. CampusVoice uses SQLite's built-in `PRAGMA user_version` inside `BEGIN IMMEDIATE` to add columns/tables, backfill integer `department_id` foreign keys from legacy text labels, and preserve historical cases and archived IP `upvotes` idempotently, while guarding against accidental downgrades (`user_version > 2`).
10. **How did frontend architecture balance analytics richness, performance, and accessibility?**
    - *Defense:* Heavy Recharts charting code is split out via `React.lazy(() => import("./pages/Dashboard"))` (`400.92 kB` lazy chunk vs. `376.75 kB` initial bundle), so public and student users never download chart libraries. Every SVG chart includes Recharts' `accessibilityLayer` paired with an expandable semantic HTML `<table>` (`<details>`), native `<dialog>` modals handle Escape/focus restoration, all interactive controls meet a `44 px` minimum height, and 9 design-token color pairs were verified in Playwright against WCAG contrast thresholds.

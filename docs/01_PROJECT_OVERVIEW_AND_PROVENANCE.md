# 01. Project Overview, Scope & Provenance

**Project Title:** CampusVoice – SWSC: Intelligent Student Grievance Management and Community Voting System for Southwestern State College  
**Classification:** Local Academic Prototype (Synthetic Demonstration Data; Verified on Windows Python 3.12 / Node.js 22+ Setup)

---

## 1. Executive Summary (Abstract-Ready)

**CampusVoice – SWSC** is a full-stack student grievance management and community issue prioritization platform tailored for **Southwestern State College (SWSC), Basundhara, Kathmandu**. Built on a **React 19** single-page application (SPA) frontend and a **Python 3.12 / FastAPI / SQLAlchemy 2.0 / SQLite** backend, the platform replaces fragmented, informal campus reporting channels with an accountable, reference-tracked resolution workflow.

Authenticated students (`citizen` role) file grievances across six SWSC-specific campus categories that automatically route to corresponding college offices, assign unique tracking references (`SWSC-YYMM-XXXXXXXXXXXX`), accept optional PNG/JPEG evidence (up to 5 MiB), and separate public display anonymity (`is_anonymous`) from strict case confidentiality (`is_restricted`). Open public grievances support community participation through one-vote-per-account upvoting and downvoting ranked by the **95% Wilson score lower bound**, alongside moderated public student discussions. Department officers (`staff` role) manage prioritized, department-scoped queues through a server-enforced resolution lifecycle (`pending → acknowledged → in_progress → resolved`, or `rejected`), issuing official timeline updates that generate in-app student notifications. Restricted cases—automatically enforced for `Student Welfare`—route exclusively to **Student Support** (`handles_restricted = True`) and administrators, remaining concealed (`HTTP 404`) from unauthorized callers, public feeds, search, voting, duplicate matching, and analytics. Administrators (`admin` role) oversee college-wide public analytics, department and staff directories, privacy-compatible open-case reassignment, student access suspension/reinstatement with instant session invalidation (`session_version`), and community comment moderation.

Operational triage is supported by three deterministic, reproducible algorithms:
1. **Weighted Priority Scoring** with word-boundary urgency tiers, safety floors, SLA deadlines, and strict isolation from community votes (`18/18` exact scores and bands on synthetic fixtures).
2. **Duplicate Complaint Detection** via `difflib.SequenceMatcher` over up to 50 recent open public same-category cases at threshold `0.68` (`Precision = 0.714`, `Recall = 0.625`, `F1 = 0.667` across 16 labeled synthetic pairs).
3. **Wilson Score Community Ranking** registered directly as a deterministic SQLite user-defined function (`10/10` distributions within `0.00001` of reference values).

---

## 2. Problem Statement

Student grievances across higher-education institutions frequently suffer from five structural breakdowns:
1. **Loss of Ownership Across Informal Channels:** Concerns raised through ad-hoc emails, paper notes, or verbal complaints lack tracking numbers, clear departmental ownership, and chronological accountability.
2. **Conflation of Anonymity and Confidentiality:** Traditional suggestion boxes force an all-or-nothing choice—either exposing a student's identity or severing account ownership so the reporter cannot track progress, edit mistakes, or receive official replies. Conversely, sensitive welfare issues require total exclusion from public views rather than mere name redaction.
3. **Biased or Unsafe Triage Ordering:** Purely chronological queues or popularity-driven triage risk burying urgent physical safety hazards (such as a live wire or gas leak) under minor complaints or hostile downvotes.
4. **Distorted Popularity Ranking & Duplicate Noise:** Naive upvote counts or raw positive percentages allow tiny vote samples (`1 up / 0 down = 100%`) to outrank broad consensus (`90 up / 10 down = 90%`), while unflagged duplicate filings fragment staff workload.
5. **Unstructured Lifecycle & Weak Governance:** Without server-enforced status transitions, department-scoped queues, SLA monitoring, student access governance, and comment moderation, administrative oversight remains inconsistent.

---

## 3. Specific Project Objectives

1. **Accountable SWSC Grievance Lifecycle:** Deliver authenticated student intake with unique references (`SWSC-YYMM-XXXXXXXXXXXX`), automatic category-to-department routing, guarded pending edit/withdrawal, strict server-enforced lifecycle transitions, official staff responses, and owner-only in-app notifications.
2. **Privacy-by-Design Access Separation:** Implement orthogonal `is_anonymous` (display-name redaction preserving ownership) and `is_restricted` (exclusive Student Support/administrator access with `404` non-disclosure and exclusion from public surfaces, analytics, and duplicate search) alongside private, signature-validated attachment downloads.
3. **Deterministic Decision-Support Algorithms:** Separate operational urgency (vote-isolated Weighted Priority Scoring and SLA breach tracking) from community support (account-backed up/down voting ranked by SQL-level Wilson Score), paired with non-destructive `SequenceMatcher` duplicate suggestions.
4. **Role-Scoped Operations & Governance:** Provide department-scoped staff queues, college-wide administrator analytics with accessible HTML data tables, stable-ID department/staff directory management, student suspension with instant session revocation, and non-destructive comment moderation.
5. **Durable Persistence & Reproducible Verification:** Enforce relational integrity (`PRAGMA foreign_keys=ON`), serialized SQLite writes (`BEGIN IMMEDIATE`), additive schema upgrades (`PRAGMA user_version` `0 → 1 → 2`), non-destructive startup with explicit opt-in `--demo` seeding, and automated API, algorithm, lint, build, and Playwright verification suites.

---

## 4. Scope Boundaries & Prototype Status

| Dimension | In Scope (Delivered & Verified) | Out of Scope (Explicitly Deferred) |
| :--- | :--- | :--- |
| **Domain & Users** | SWSC 6-category taxonomy; 5 operational personas (Visitor, Student/`citizen`, Department Staff, Student Support Staff, Administrator); optional private student study profile (`BCA`, `BBM`, `BBS`, `BSW`, `Other`). | Institutional SSO / LDAP / live enrollment verification; multi-campus tenancy; email verification, password reset, and MFA. |
| **Intake & Lifecycle** | Authenticated intake, PNG/JPEG attachments (`≤ 5 MiB`), automatic routing, orthogonal anonymity & restriction, guarded pending edit (0 votes) & withdraw, strict transitions, official replies, in-app notifications, admin reassignment. | Automated case merging; email/SMS/push notifications; automated SLA escalation jobs; PDF/video/multi-file uploads; GPS map intake. |
| **Community & Governance** | Public search/filter/sort/pagination, account-backed up/down voting (`+1`/`-1`/switch/remove, self-vote blocked), Wilson ranking, public student discussion (anonymous default; anonymous owners protected), admin student suspension & comment moderation. | Threaded replies; student comment edit/delete; automated profanity filtering; community comment flagging. |
| **Intelligence & Analytics** | Rule-based priority scoring, `SequenceMatcher` duplicate suggestions, 95% Wilson lower bound, 14-day UTC filed/resolved trends, category/priority/status/department breakdowns, mean resolution hours, open SLA breach counts. | Trained ML/NLP classifiers or LLM embeddings; Nepali/multilingual text matching; predictive SLA forecasting; CSV/PDF exports. |
| **Operations & Security** | Local loopback launcher (`start.py`/`start.bat`/`start.sh`), optional Docker Compose config, bcrypt cost-12, HS256 JWT + `HttpOnly; SameSite=Strict` cookie, CSRF header, `session_version` revocation, additive migrations. | HTTPS/TLS termination; distributed rate limiting; DB/file encryption at rest; malware scanning / EXIF stripping; immutable audit log; formal WCAG 2.2 / screen-reader audit; production dependency upgrades. |

**Current Delivery Assessment:** CampusVoice – SWSC is complete and verified for a **local, synthetic academic demonstration** on Windows (Python 3.12 + Node.js 22+/24 LTS). All six end-to-end operational scenarios (A–F), SQLite restarts, additive migrations, responsive UI redesign checks, and governance workflows passed. Clean network registry installation, dependency advisory remediation, and Docker Compose runtime execution remain open prior to any institutional deployment (see [10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md](10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md)).

---

## 5. Provenance, Original Contributions & Attribution

CampusVoice – SWSC is adapted from **CivicTrack**, a municipal public-issue management hackathon project maintained at [`anmolugale13/CivicTrack`](https://github.com/anmolugale13/CivicTrack) (see root [NOTICE.md](../NOTICE.md)).

### Upstream Git Baseline Evidence
- **Initial Visible Baseline Commit:** `b2c7d80bae6b2a42d01e9daaffb601dd09171ee3` (*"Initial commit"*, author recorded as **Anmol**), containing the base React/FastAPI/SQLite scaffold, municipal flows, one-way IP upvoting, initial priority heuristic, and sequence matcher.
- **Post-Baseline Upstream Commits (`b2c7d80` → `08805b98458c880bcec1f19fa17db9d15ec2b19b`):** Four commits (`8b41ed4`, `30ac5cc`, `8af5b1d`, `08805b9`) modified only `README.md` and `vercel.json`.
- **License Status:** The upstream `README` states the **MIT License**, but the inspected upstream Git tree contains **no standalone `LICENSE` or copyright/permission notice file**. Original CivicTrack credit must be preserved in all academic presentations, and the complete upstream notice must be obtained from the maintainer before wider redistribution.

### Inherited Baseline vs. Original CampusVoice – SWSC Contributions

| Area | Inherited CivicTrack Baseline (`b2c7d80` – `08805b9`) | Original CampusVoice – SWSC Adaptation |
| :--- | :--- | :--- |
| **Domain & UI** | Municipal report portal, municipal categories/examples, basic React/Tailwind layout, 10 routes, 12 API endpoints. | Full SWSC institutional identity, 6 SWSC campus categories & offices, accessible role-based workspace redesign (collapsible sidebar, native mobile `<dialog>` drawer, SWSC design system, bespoke `campus-community.webp`), 12 routes, 37 API endpoints. |
| **Database & Persistence** | 5 tables (`users`, `categories`, `complaints`, `complaint_updates`, `upvotes`), string department names, no `PRAGMA foreign_keys=ON`, destructive seed path. | 10 normalized tables adding `departments`, `votes`, `notifications`, `study_profiles`, `community_comments`; integer department FKs; composite vote PK & `CHECK` constraints; `PRAGMA foreign_keys=ON`; `BEGIN IMMEDIATE` write locks; additive idempotent migrations (`PRAGMA user_version` `0 → 1 → 2`); non-destructive startup & explicit `--demo`/`--admin` CLI seeding. |
| **Workflows & RBAC** | Public intake, name-based My Reports, shared unscoped staff/admin updates, public timeline notes. | Authenticated `reporter_id` ownership, department-FK queue scoping, strict `NEXT_STATUSES` transition engine, private official timeline updates, owner-only in-app notifications, guarded pending edit (0 votes) & withdraw, admin department/staff CRUD, privacy-compatible open-case reassignment. |
| **Privacy & Attachments** | Inconsistent anonymous redaction; public FastAPI `StaticFiles` upload mount with unchecked files; no restricted tier. | Uniform `is_anonymous` redaction; orthogonal `is_restricted` tier (auto-enforced on `Student Welfare`, routed to `Student Support`, `404` concealment, excluded from public search/votes/duplicates/analytics); private non-mounted `uploads/` with `Content-Length` ceiling, 5 MiB limit, PNG/JPEG magic-byte + MIME check, UUID filenames, and owner/handler-only downloads. |
| **Voting, Discussion & Governance** | One-way IP-fingerprint upvotes (`upvotes`) sorted by raw count; no discussions or moderation. | Account-backed up/down voting (`votes`, `+1`/`-1`/switch/remove, self-vote prevention, batch `/vote-state`), SQL-level Wilson Score ranking, public student discussion (anonymous by default; anonymous owners protected), optional private `study_profiles`, admin student access suspension (`session_version` instant token revocation), and comment hide/restore moderation. |
| **Algorithms** | Category weights + substring urgency + capped upvote bonus in priority; `SequenceMatcher` at `0.55`. | SWSC category weights, whole-word regex urgency tiers with safety floors (`80`/`60`), strict **vote isolation** from priority; symmetric normalized `SequenceMatcher(..., autojunk=False)` at threshold `0.68` excluding restricted cases; deterministic SQLite `wilson_score` UDF; reproducible `evaluate_algorithms.py` + `fixtures.json` benchmark. |
| **Security & Verification** | Source-baked JWT config; `localStorage` tokens; syntax checks only. | Env-configured or random 48-byte HS256 secret, 2-hour expiry, `HttpOnly; SameSite=Strict` cookie + `X-CampusVoice-Request: 1` CSRF guard, bcrypt cost-12 (10–72 byte check), blocked legacy CivicTrack credentials, explicit CORS allowlist, security headers, 12 live-HTTP/migration `unittest` cases, and 3 Playwright E2E suites. |

### AI-Assistance Disclosure Note
Finalization of the CampusVoice adaptation (application code, automated verification suites, visual redesign, and documentation) was **AI-assisted**. Authors submitting this project to SWSC should clearly distinguish independently authored components from AI-assisted work in accordance with institutional academic integrity policy.

<div align="center">

# CampusVoice – SWSC

**Intelligent Student Grievance Management and Community Voting System for Southwestern State College**

[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI 0.115](https://img.shields.io/badge/FastAPI-0.115.0-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=0B203D)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8.2-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 3.4](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite + SQLAlchemy 2](https://img.shields.io/badge/SQLite-SQLAlchemy_2.0-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlalchemy.org/)
[![Status: Academic Prototype](https://img.shields.io/badge/Status-Academic_Prototype-F68A43?style=flat-square)](docs/01_PROJECT_OVERVIEW_AND_PROVENANCE.md)

[Features](#key-features) • [Screenshots](#interface-preview) • [Quick Start](#quick-start) • [Architecture](#system-architecture) • [Algorithms](#intelligent-algorithms--evaluation) • [API Reference](#api-overview) • [Testing](#testing--verification) • [Documentation](#documentation-index)

</div>

---

**CampusVoice – SWSC** is a full-stack student grievance portal built for Southwestern State College (SWSC). Students file campus concerns with automatic department routing, optional anonymity or restricted confidentiality, and image evidence; follow department responses via in-app notifications; and participate in community voting and discussion on open public reports. Department staff manage prioritized queues through a strict resolution lifecycle, while administrators oversee college-wide analytics, department/staff directories, student account access, and comment moderation.

> [!NOTE]
> CampusVoice is a local academic prototype designed for synthetic demonstration data. Review [Security, Privacy & Governance](docs/08_SECURITY_PRIVACY_AND_GOVERNANCE.md) and [Setup, Limitations & Roadmap](docs/10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md) before any institutional deployment.

<p align="center">
  <img src="docs/assets/landing.png" alt="CampusVoice – SWSC Institutional Landing Page" width="920" />
</p>

---

## Key Features

### For Students (`citizen` role)
- **Guided Grievance Filing**: Five-section intake form with live office and privacy preview, automatic category-to-department routing, generated tracking references (`SWSC-YYMM-XXXXXXXXXXXX`), optional campus location, and optional PNG/JPEG attachments (up to 5 MiB).
- **Separate Anonymity & Confidentiality Controls**:
  - **Hide my name (`is_anonymous`)**: Redacts the reporter's name on public views while preserving account ownership, edit/withdraw rights, and status notifications.
  - **Restricted access (`is_restricted`)**: Routes sensitive grievances exclusively to **Student Support** and administrators—concealing them (`404`) from public feeds, search, voting, duplicate matching, and analytics. `Student Welfare` reports enforce restricted visibility automatically.
- **Self-Service & Live Tracking**: Edit pending grievances prior to receiving any votes, withdraw pending cases, inspect chronological official updates, and receive in-app notifications for status transitions, staff responses, and reassignments.
- **Optional Private Study Profile**: Save and update programme (`BCA`, `BBM`, `BBS`, `BSW`, or `Other`), semester (`1–8`), and academic year (`1–4`) privately on the student account.
- **Community Feed, Voting & Discussion**: Search and filter public grievances by category, department, status, or priority; sort by priority, Wilson community score, upvotes, or date; cast, switch, or remove a single account-backed upvote (`+1`) or downvote (`-1`) on other students' open public reports; and join public student discussions (anonymous by default; anonymous case owners remain anonymous).

### For Department Staff (`staff` role) & Student Support
- **Prioritized Department Queue**: View complaints routed to your assigned office ordered by operational priority score or recent activity, with overdue SLA badges and keyword/status filters.
- **Enforced Case Lifecycle**: Advance assigned complaints through valid transitions (`Pending → Acknowledged → In Progress → Resolved`, or `Rejected` from any open state) and post official timeline responses that automatically notify the student.
- **Restricted Case Handling**: Officers assigned to a restricted-handling department (such as **Student Support**) can securely process confidential cases and download authorized attachments.
- **Department Analytics**: Review public status, priority, category, SLA breach, and 14-day trend charts scoped to your assigned department.

### For Administrators (`admin` role)
- **College-Wide Analytics Dashboard**: Track 14-day UTC filed vs. resolved trends, category/priority/status breakdowns, per-department mean resolution hours, and open SLA breaches—each paired with accessible HTML data tables.
- **Global Queue & Reassignment**: Review all authorized cases college-wide and reassign open complaints across privacy-compatible departments.
- **Directory Management** (`/administration`): Create and rename campus departments, provision staff accounts, and update staff department assignments.
- **Governance & Moderation** (`/administration/governance`): Search the student directory, suspend or reinstate student accounts (immediately invalidating active sessions via `session_version` rotation while preserving case history), and hide or restore community discussion comments.

---

## Interface Preview

Screenshots captured from the running application using local demo accounts and synthetic records (see [UI Design & Accessibility](docs/07_UI_DESIGN_AND_ACCESSIBILITY.md) for mobile views, accessibility checks, and the complete 32-figure visual manifest).

| Student Workspace | Community Feed & Wilson Voting |
| :---: | :---: |
| ![Student Overview](docs/assets/student.png) | ![Community Feed](docs/assets/community.png) |
| **Structured Grievance Submission** | **Case Detail, Timeline & Staff Actions** |
| ![Grievance Submission](docs/assets/submission.png) | ![Staff Case Detail](docs/assets/staff-case.png) |

<details>
<summary><strong>View Administrator Analytics, Department Management & Moderation Screenshots</strong></summary>

| Administrator Analytics Dashboard | Department & Staff Directory | Comment Moderation |
| :---: | :---: | :---: |
| ![Administrator Dashboard](docs/assets/administrator.png) | ![Administration Directory](docs/assets/administration.png) | ![Comment Moderation](docs/assets/comment-moderation.png) |

</details>

---

## Quick Start

### Prerequisites
- **Python 3.12** (strictly required by the launcher and pinned backend dependencies)
- **Node.js 22 LTS (`>= 22.12.0`)** or **Node.js 24 LTS** with `npm`

### Option 1: One-Command Academic Demo Launcher (Recommended)

The root launcher (`start.py`, wrapped by `start.bat` and `start.sh`) validates runtimes and ports (`8000` and `5173`), provisions `backend/.venv` and `frontend/node_modules` if needed, seeds synthetic demo data when `--demo` is passed, starts FastAPI and Vite, waits for readiness, and shuts both down cleanly on `Ctrl+C`.

**Windows (PowerShell):**
```powershell
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
.\start.bat --demo
```

**Linux / macOS:**
```bash
export CAMPUSVOICE_DATA_DIR="$(mktemp -d /tmp/campusvoice-demo-XXXXXX)"
bash start.sh --demo
```

> [!TIP]
> - Keep the terminal open while using the app; press `Ctrl+C` to stop both servers.
> - Reuse the same `CAMPUSVOICE_DATA_DIR` path to preserve your demo data across restarts.
> - Run plain `.\start.bat` (or `bash start.sh`) without `--demo` to initialize the campus department/category catalog **without** creating synthetic demo accounts.

| Service | Local URL |
| :--- | :--- |
| **CampusVoice Web App** | [http://127.0.0.1:5173](http://127.0.0.1:5173) |
| **FastAPI Interactive Docs (Swagger UI)** | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) |
| **OpenAPI JSON Schema (offline-friendly)** | [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json) |
| **API Health Check** | [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health) |

#### Synthetic Demo Accounts

Created **only** when `--demo` runs against an empty database (no existing users or complaints). All demo accounts share the password **`CampusVoice-Demo-2026`** and include 6 seeded sample cases (5 public across multiple lifecycle states + 1 anonymous restricted Student Welfare case).

| Role | Email | Assigned Department | Notes |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@swsc.example.com` | — | College-wide analytics, departments, staff, moderation |
| **Facilities Officer** | `facilities@swsc.example.com` | Facilities | Standard department staff queue |
| **Student Support Officer** | `support@swsc.example.com` | Student Support | Authorized to handle restricted/confidential cases |
| **IT Officer** | `it@swsc.example.com` | IT Services | Standard department staff queue |
| **Student 1** | `student1@swsc.example.com` | — | Pre-seeded voter on demo public reports |
| **Student 2** | `student2@swsc.example.com` | — | Pre-seeded voter on demo public reports |
| **Student 3** | `student3@swsc.example.com` | — | Reporter/owner of the 6 seeded demo complaints |

<details>
<summary><strong>Option 2: Manual Setup (Backend + Frontend Terminals & Custom Admin Provisioning)</strong></summary>

**Terminal 1 — Backend API (`http://127.0.0.1:8000`):**
```powershell
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check

# Either seed synthetic demo accounts + cases:
.\.venv\Scripts\python.exe -m app.seed --demo
# OR provision a single local administrator interactively (without demo fixtures):
# .\.venv\Scripts\python.exe -m app.seed --admin admin@swsc.edu.np

.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

**Terminal 2 — Frontend SPA (`http://127.0.0.1:5173`):**
```powershell
Set-Location frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

</details>

<details>
<summary><strong>Option 3: Docker Compose</strong></summary>

```bash
docker compose up --build -d
# Optional: seed demo accounts and cases into an empty backend_data volume
docker compose exec backend python -m app.seed --demo
```

- Frontend (Nginx) is bound to `127.0.0.1:5173` and proxies `/api/` to `backend:8000` (with `client_max_body_size 6m`).
- Backend persists SQLite and uploads in the named `backend_data` volume (`/app/app`).
- *Note: Compose configuration is provided for convenience; Docker runtime was unavailable for end-to-end verification in the original Windows build environment.*

</details>

---

## Configuration

| Environment Variable | Scope | Default | Description |
| :--- | :--- | :--- | :--- |
| `CAMPUSVOICE_DATA_DIR` | Backend | `backend/app` | Directory storing `campusvoice.db` and private `uploads/` (automatically migrates a legacy `civictrack.db` if `campusvoice.db` does not exist). |
| `CAMPUSVOICE_JWT_SECRET` | Backend | Random 48-byte URL-safe key per process | Optional HS256 signing key (**must be ≥ 32 UTF-8 bytes**). Set for restart-stable sessions. |
| `CAMPUSVOICE_SECURE_COOKIE` | Backend | Unset (`False`) | Set to `1` when serving over HTTPS to enable the `Secure` cookie attribute. |
| `CAMPUSVOICE_ORIGINS` | Backend | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated explicit CORS origins (wildcards `*` are ignored). |
| `CAMPUSVOICE_API_TARGET` | Frontend (Vite) | `http://127.0.0.1:8000` | Upstream API target for Vite's `/api` dev/preview proxy. |
| `VITE_API_URL` | Frontend (Build) | Empty (same-origin `/api` proxy) | Optional cross-origin API base URL for custom deployments. |

---

## System Architecture

CampusVoice follows a clean client-server architecture where the browser communicates over a same-origin `/api` proxy (Vite in development, Nginx in Docker) to a FastAPI backend backed by SQLAlchemy and SQLite. All authorization, privacy boundaries, lifecycle rules, priority calculations, and Wilson rankings are enforced server-side.

```mermaid
flowchart LR
  Browser["React 19 SPA"] --> Proxy["Vite Dev Proxy / Nginx"]
  Proxy -->|"/api/*"| API["FastAPI Routers"]
  API --> Auth["JWT + HttpOnly Cookie & RBAC"]
  API --> Policy["Visibility, Workflow & Moderation"]
  API --> Logic["Priority, SequenceMatcher & Wilson"]
  Auth --> ORM["SQLAlchemy 2.0 ORM"]
  Policy --> ORM
  Logic --> ORM
  ORM --> DB[("SQLite (10 tables + custom wilson_score)")]
  Policy --> Files[("Private uploads/ Directory")]
```

### Complaint Lifecycle

State transitions are strictly enforced in [`backend/app/routers/complaints_router.py`](backend/app/routers/complaints_router.py) under serialized SQLite write transactions (`BEGIN IMMEDIATE`).

```mermaid
stateDiagram-v2
  [*] --> Pending: Student submits
  Pending --> Pending: Owner edits (0 votes only)
  Pending --> Acknowledged: Assigned staff / admin
  Acknowledged --> InProgress: Assigned staff / admin
  InProgress --> Resolved: Assigned staff / admin
  Pending --> Rejected: Assigned staff / admin
  Acknowledged --> Rejected: Assigned staff / admin
  InProgress --> Rejected: Assigned staff / admin
  Pending --> Withdrawn: Owner withdraws
  Resolved --> [*]
  Rejected --> [*]
  Withdrawn --> [*]
```

### Default Campus Catalog & Routing

Initialized automatically on startup by [`backend/app/initialize.py`](backend/app/initialize.py):

| Category | Base Weight | Default Department | Restricted by Default? |
| :--- | :---: | :--- | :---: |
| **Campus Safety** | `56` | Campus Safety | No |
| **Student Welfare** | `40` | Student Support | **Yes** (`handles_restricted = True`) |
| **IT and Connectivity** | `36` | IT Services | No |
| **Academic Services** | `30` | Academic Affairs | No |
| **Campus Facilities** | `25` | Facilities | No |
| **Library Services** | `18` | Library | No |

---

## Intelligent Algorithms & Evaluation

All three decision-support algorithms live in [`backend/app/scoring.py`](backend/app/scoring.py) and [`backend/app/utils.py`](backend/app/utils.py), and are reproducibly evaluated against [`backend/evaluation/fixtures.json`](backend/evaluation/fixtures.json) via `backend/evaluate_algorithms.py`.

| Algorithm | Design & Formula | Operational Behavior | Synthetic Benchmark Result |
| :--- | :--- | :--- | :--- |
| **Weighted Priority Scoring** | Matches word-boundary urgency tiers in normalized title + description. Applies strongest tier's boost `b` and safety floor `f`:<br>`score = min(100, max(f, base_weight + b))`<br>• **Critical tier** (`fire`, `live wire`, `gas leak`, `attack`, …): `+28`, floor `80`<br>• **High tier** (`danger`, `urgent`, `power outage`, `harassment`, …): `+16`, floor `60`<br>• **Medium tier** (`noise`, `garbage`, `parking`, …): `+6`, floor `0` | Bands & SLA targets:<br>• **Critical (`80–100`)**: 24 h<br>• **High (`60–79`)**: 72 h<br>• **Medium (`35–59`)**: 168 h<br>• **Low (`0–34`)**: 336 h<br>**Vote-isolated**: community downvotes never reduce operational urgency. | **18 / 18** exact scores and priority bands. Verified live that downvoting a live-wire case leaves it Critical (`84/100`). |
| **Duplicate Complaint Detection** | Compares normalized text (`title + description`) against up to **50** most recent open public same-category cases using `difflib.SequenceMatcher(..., autojunk=False)`. Flags the highest ratio `≥ 0.68`. | Advisory link + similarity percentage stored on intake and eligible edits; **never auto-merges**. Restricted cases are completely excluded. | **16 labeled pairs** at threshold `0.68`:<br>**Precision `0.714`** · **Recall `0.625`** · **F1 `0.667`** (`TP=5, FP=2, TN=6, FN=3`). |
| **Wilson Score Community Ranking** | Lower endpoint of the 95% two-sided Wilson confidence interval (`z = 1.96`) on account-based upvotes (`u`) and downvotes (`d`), clipped at `0.0`:<br>`(p + z²/2n - z√(p(1-p)/n + z²/4n²)) / (1 + z²/n)` | Registered as a deterministic SQLite function (`wilson_score(up, down)`) so ranking and tie-breaking (`created_at DESC, id DESC`) execute in SQL prior to pagination. | **10 / 10** distributions within `0.00001` of reference values, plus live SQL tie-breaking and cross-page checks. |

See [Algorithms & Evaluation](docs/06_ALGORITHMS_AND_EVALUATION.md) for threshold sensitivity comparisons (`0.55` vs `0.68` vs `0.78`), Mermaid flowcharts, and known limitations.

---

## Technology Stack

| Layer | Technologies & Pinned Versions |
| :--- | :--- |
| **Backend** | Python `3.12`, FastAPI `0.115.0`, Uvicorn `0.30.6`, SQLAlchemy `2.0.35`, Pydantic `2.9.2`, `email-validator 2.2.0`, `python-multipart 0.0.9` |
| **Auth & Security** | `passlib[bcrypt] 1.7.4` + `bcrypt 4.0.1` (cost 12), `python-jose[cryptography] 3.3.0` (HS256 JWT, 120 min expiry) |
| **Database** | SQLite with `PRAGMA foreign_keys=ON`, `BEGIN IMMEDIATE` write locking, custom `wilson_score` SQL function, additive migrations (`PRAGMA user_version = 2`) |
| **Frontend** | React `19.2.8`, React Router `7.18.3`, Tailwind CSS `3.4.19`, Axios `1.20.0`, Recharts `3.10.1`, Lucide React `1.39.0` *(Note: `framer-motion`, `date-fns`, and `clsx` exist in `package.json` as inherited unused dependencies)* |
| **Build & Quality** | Vite `8.2.2`, Oxlint `1.81.0`, Python `unittest` (live HTTP + SQLite migration tests), Playwright Chromium/Edge smoke & responsive suites |
| **Deployment** | Cross-platform Python supervisor (`start.py` / `start.bat` / `start.sh`), Docker Compose + Nginx Alpine reverse proxy |

---

## Repository Structure

```text
CampusVoice/
├── start.py                            # Supervised local launcher (dependency checks, seeding, API + Vite)
├── start.bat / start.sh                # Windows and Bash wrappers for start.py
├── docker-compose.yml                  # Optional containerized deployment (FastAPI + Nginx SPA)
├── NOTICE.md                           # Third-party attribution & license notice
├── NOTICE.md                           # Third-party attribution & license notice
├── backend/
│   ├── Dockerfile & requirements.txt   # Pinned Python 3.12 backend environment
│   ├── evaluate_algorithms.py          # Reproducible algorithm benchmark CLI
│   ├── evaluation/fixtures.json        # Synthetic labeled fixtures (priority, duplicates, Wilson)
│   ├── app/
│   │   ├── main.py                     # FastAPI app, CORS, upload ceiling & security headers middleware
│   │   ├── database.py                 # SQLite engine, PRAGMA foreign_keys, wilson_score UDF, write locking
│   │   ├── initialize.py               # Safe DB bootstrap, campus catalog, additive v0→v1→v2 migrations
│   │   ├── models.py                   # 10 SQLAlchemy ORM tables & CHECK/FK constraints
│   │   ├── schemas.py                  # Strict Pydantic v2 request/response contracts (extra="forbid")
│   │   ├── auth.py                     # Bcrypt hashing, HS256 JWT, HttpOnly cookie, CSRF & RBAC guards
│   │   ├── scoring.py                  # Priority scoring, SequenceMatcher similarity, Wilson lower bound
│   │   ├── utils.py                    # Reference codes, public query filter, duplicate search, SLA helpers
│   │   ├── seed.py                     # Explicit --demo fixture seeder & --admin interactive CLI
│   │   └── routers/                    # auth, complaints, analytics, admin, notifications API routers
│   └── tests/
│       ├── test_workflows.py           # 10 live-HTTP end-to-end workflow, concurrency & security tests
│       ├── test_migration.py           # 3 additive SQLite & legacy DB file migration tests
│       └── legacy_schema.sql           # Legacy v0 schema snapshot for migration verification
├── frontend/
│   ├── Dockerfile & nginx.conf         # Multi-stage Node 22 build + Nginx SPA & /api reverse proxy
│   ├── package.json & vite.config.js   # Frontend dependencies, Oxlint & /api dev proxy
│   ├── src/
│   │   ├── App.jsx                     # Role-guarded routes & lazy-loaded analytics dashboard
│   │   ├── api/client.js               # Axios instance (withCredentials + X-CampusVoice-Request header)
│   │   ├── context/AuthContext.jsx     # Session bootstrap, login/register/logout & study profile state
│   │   ├── pages/                      # Home, Reports, ReportDetail, Submit, MyReports, Dashboard,
│   │   │                               # Administration, Governance, Login, Register, About, NotFound
│   │   ├── components/                 # Navbar, AuthFrame, Brand, Badge, CommunityDiscussion,
│   │   │                               # ProtectedRoute, StudyFields, StudyProfile, UI, Footer
│   │   └── utils/                      # Formatting and study profile helpers
│   └── tests/
│       ├── browser-smoke.mjs           # End-to-end Chrome scenarios A–F + mobile layout check
│       ├── ui-redesign.mjs             # 112 page/viewport responsive, chart & contrast checks
│       └── governance-smoke.mjs        # Study profile, public discussion, moderation & suspension E2E
└── docs/                               # Consolidated, code-verified project documentation & UI screenshots
    ├── 01..11_*.md                     # 11 self-contained guides (overview, specs, API, DB, tests, viva)
    └── assets/                         # 32 final desktop, mobile, state & governance screenshots
```

---

## API Overview

The REST API serves JSON at `/api/*` using either an `HttpOnly` session cookie (with `X-CampusVoice-Request: 1` on mutating requests) or `Authorization: Bearer <token>`. See [REST API Reference](docs/05_REST_API_REFERENCE.md) for full request/response contracts and status codes.

| Domain | Endpoints | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Authentication & Profile** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `PUT /api/auth/study-profile` | Public / Signed in / Student |
| **Grievances & Files** | `GET /api/complaints/categories` · `GET /api/complaints` · `POST /api/complaints` · `GET /api/complaints/mine` · `GET /api/complaints/queue` · `GET /api/complaints/{id}` · `PATCH /api/complaints/{id}` · `DELETE /api/complaints/{id}` · `GET /api/complaints/{id}/attachment` | Public / Student / Staff / Admin (visibility-scoped) |
| **Voting & Discussion** | `GET /api/complaints/vote-state` · `PUT /api/complaints/{id}/vote` · `DELETE /api/complaints/{id}/vote` · `GET /api/complaints/{id}/discussion` · `POST /api/complaints/{id}/discussion` | Public (read) / Eligible Student (write) |
| **Case Handling** | `PATCH /api/complaints/{id}/status` · `POST /api/complaints/{id}/comment` · `PATCH /api/complaints/{id}/assignment` | Assigned Staff / Admin |
| **Analytics** | `GET /api/analytics/public` · `GET /api/analytics` | Public / Staff (dept-scoped) & Admin (college-wide) |
| **Administration** | `GET/POST /api/admin/departments` · `PATCH /api/admin/departments/{id}` · `GET/POST /api/admin/staff` · `PATCH /api/admin/staff/{id}` · `GET /api/admin/students` · `PATCH /api/admin/students/{id}/access` · `GET /api/admin/comments` · `PATCH /api/admin/comments/{id}` | Admin only |
| **Notifications** | `GET /api/notifications` · `PATCH /api/notifications/{id}` | Student (owner only) |

### Database Schema Summary

SQLite stores ten normalized tables (`users`, `departments`, `categories`, `complaints`, `complaint_updates`, `study_profiles`, `community_comments`, `votes`, `notifications`, and archived `upvotes`) with `PRAGMA foreign_keys=ON`. Composite primary key `(complaint_id, voter_id)` and `CHECK (value IN (-1, 1))` enforce one vote per student per grievance at the database layer. Additive migrations (`PRAGMA user_version` `0 → 1 → 2`) and safe filename migration (`civictrack.db → campusvoice.db`) upgrade legacy SQLite databases in place without losing historical rows. See [Database Schema & Migrations](docs/04_DATABASE_SCHEMA_AND_MIGRATIONS.md) for the full ER diagram.

---

## Security & Privacy Highlights

- **Credential & Session Hardening**: Passwords use bcrypt (cost 12, 10–72 byte validation; legacy upstream default demo credentials blocked). Sessions use 2-hour HS256 JWTs delivered in `HttpOnly; SameSite=Strict` cookies (`path=/api`), paired with a mandatory `X-CampusVoice-Request: 1` header on cookie-authenticated mutations.
- **Immediate Suspension Enforcement**: Suspending or reinstating a student increments `users.session_version`, invalidating previously issued tokens on the next request while keeping historical complaints intact.
- **Strict Visibility Isolation**: Unauthorized requests for restricted or withdrawn cases return `404` to prevent existence disclosure. Restricted cases are excluded from public listing, search, voting, duplicate matching, discussion, and analytics.
- **Safe Attachment Handling**: Uploads are **not** statically mounted. Intake enforces a `Content-Length` ceiling, 5 MiB size limit, PNG/JPEG magic-byte inspection matching the declared MIME type, randomized filenames, and owner/handler-only downloads served with `application/octet-stream` and `X-Content-Type-Options: nosniff`.
- **Response & Input Hygiene**: API responses send `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`; validation errors omit echoed sensitive input; SQLAlchemy hides bind parameters in error output; and Uvicorn runs with `--no-access-log`.

> [!WARNING]
> **Known Prototype Limits**: Self-registration has no institutional SSO/enrollment verification, rate limiting, or MFA; local SQLite/uploads lack application-level encryption and malware scanning; and pinned Starlette, `python-multipart`, and `python-jose` versions have published advisories that should be audited and upgraded in a network-enabled environment before any production deployment. See [Security, Privacy & Governance](docs/08_SECURITY_PRIVACY_AND_GOVERNANCE.md) and [Setup, Deployment & Limitations](docs/10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md).

---

## Testing & Verification

### Backend Tests & Algorithm Evaluation

Run from `backend/` using the Python 3.12 virtual environment (requires only project dependencies and Python's standard library; uses isolated temporary databases):

```powershell
Set-Location backend

# Live HTTP workflow, RBAC, concurrency, privacy & SQLite migration tests (13 tests)
.\.venv\Scripts\python.exe -m unittest discover -s tests -v

# Reproducible algorithm accuracy & F1 evaluation
.\.venv\Scripts\python.exe evaluate_algorithms.py
```

### Frontend Lint, Build & Browser E2E Suites

Run from `frontend/`:

```powershell
Set-Location frontend

# Lint (Oxlint) & production bundle check (Vite)
npm run lint
npm run build
```

With the demo server running (`.\start.bat --demo` on an isolated `CAMPUSVOICE_DATA_DIR`) and Playwright + Chrome/Edge available locally (set `CAMPUSVOICE_PLAYWRIGHT` if referencing an external Playwright install):

```powershell
node tests/browser-smoke.mjs      # Scenarios A–F end-to-end + 390px mobile overflow check
node tests/ui-redesign.mjs        # 112 page/viewport responsive, chart & contrast checks
node tests/governance-smoke.mjs   # Study profile, discussion, moderation & session revocation
```

Full verification results and scenario logs are recorded in [Testing & Verification](docs/09_TESTING_AND_VERIFICATION.md).

---

## Documentation Index

All authoritative, code-verified guides and visual assets are consolidated cleanly inside [`docs/`](docs/):

| # | Document | Coverage |
| :-: | :--- | :--- |
| **01** | [Project Overview & Provenance](docs/01_PROJECT_OVERVIEW_AND_PROVENANCE.md) | Abstract summary, problem statement, objectives, scope, attribution & status |
| **02** | [Requirements & Actors](docs/02_REQUIREMENTS_AND_ACTORS.md) | 5-persona permission matrix, FR-1..FR-17, NFR-1..NFR-8 & feature completion matrix |
| **03** | [System Architecture & Stack](docs/03_SYSTEM_ARCHITECTURE_AND_STACK.md) | Client-server architecture, pinned & locked tech stack, 4 Mermaid diagrams |
| **04** | [Database Schema & Migrations](docs/04_DATABASE_SCHEMA_AND_MIGRATIONS.md) | 10-table dictionary, Mermaid ER diagram, concurrency, migrations `0→1→2` & seed catalog |
| **05** | [REST API Reference](docs/05_REST_API_REFERENCE.md) | Backend module map & complete 37-endpoint API reference |
| **06** | [Algorithms & Evaluation](docs/06_ALGORITHMS_AND_EVALUATION.md) | Priority scoring, `SequenceMatcher` duplicates, Wilson ranking & live benchmarks |
| **07** | [UI Design & Accessibility](docs/07_UI_DESIGN_AND_ACCESSIBILITY.md) | React SPA routes, SWSC design tokens, accessibility & 32-figure visual manifest (`docs/assets/`) |
| **08** | [Security, Privacy & Governance](docs/08_SECURITY_PRIVACY_AND_GOVERNANCE.md) | Bcrypt, HS256 JWT, `HttpOnly` cookie, CSRF header, `session_version`, `404` & upload guards |
| **09** | [Testing & Verification](docs/09_TESTING_AND_VERIFICATION.md) | Live-verified backend/lint/build ledger, Playwright E2E suites & reproduction commands |
| **10** | [Setup, Deployment & Limitations](docs/10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md) | Local launcher, environment variables, Docker notes, open advisories & P0–P2 roadmap |
| **11** | [Report Guide, Demo & Viva](docs/11_REPORT_GUIDE_DEMO_AND_VIVA.md) | Title placeholders, chapter ToC, 12-min demo script, 10 trade-offs & 62 viva Q&As |

---

## Attribution & License

CampusVoice – SWSC is adapted from the **CivicTrack** open-source project by Anmol ([`anmolugale13/CivicTrack`](https://github.com/anmolugale13/CivicTrack)), whose upstream README cites the **MIT License** (no standalone `LICENSE` notice file is present in the upstream snapshot). Original attribution, provenance details, and module-level contributions are recorded in:

- [Third-Party Attribution Notice](NOTICE.md)
- [Project Overview & Provenance](docs/01_PROJECT_OVERVIEW_AND_PROVENANCE.md)
- [Upstream CivicTrack Repository](https://github.com/anmolugale13/CivicTrack#license)
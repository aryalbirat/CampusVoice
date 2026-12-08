# 03. System Architecture & Technology Stack

This document specifies the client-server architecture, exact pinned and lockfile-resolved software stack, engineering justifications, and core Mermaid system diagrams verified directly against `backend/requirements.txt`, `frontend/package.json`, `frontend/package-lock.json`, `backend/app/main.py`, and `frontend/src/`.

---

## 1. High-Level Client-Server Architecture

CampusVoice – SWSC uses a clean, server-authoritative client-server architecture:

1. **Presentation Layer (React 19 SPA):** Served at `http://127.0.0.1:5173` via Vite (local development) or Nginx (optional Docker). The shared `Shell` (`frontend/src/components/Navbar.jsx`) switches cleanly between an institutional public layout (utility bar, white masthead, footer) on public routes and a role-scoped workspace layout (collapsible deep-navy sidebar on desktop, native `<dialog>` drawer below `1024 px`) for authenticated users. By default, `VITE_API_URL` is empty so all API calls travel over same-origin `/api/*` paths.
2. **Reverse Proxy Layer (Vite Dev/Preview Proxy or Nginx):** Proxies `/api/*` requests directly to FastAPI (`http://127.0.0.1:8000` locally or `http://backend:8000` in Docker). In Docker, Nginx serves static production bundles from `/usr/share/nginx/html`, enforces `client_max_body_size 6m`, and routes unknown frontend paths to `/index.html`.
3. **Application & Policy Layer (FastAPI ASGI):**
   - `protect_responses` HTTP middleware validates `Content-Length` ceilings on `POST /api/complaints` (`≤ 5 MiB + 64 KiB`) and attaches `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store` headers.
   - Five modular FastAPI routers (`auth`, `complaints`, `analytics`, `admin`, `notifications`) plus `/api/health` serve **37** endpoints.
   - Layered dependency guards (`get_current_user`, `require_user`, `require_student`, `require_staff`, `require_admin`) verify cookies/bearer tokens, enforce the `X-CampusVoice-Request: 1` CSRF header on cookie writes, re-validate `is_active` and `session_version` against SQLite, and enforce ownership, department scoping, visibility isolation, and lifecycle state transitions.
4. **Decision-Support Layer (`scoring.py`, `utils.py`):** Executes deterministic weighted priority scoring, `SequenceMatcher` duplicate candidate matching, SLA breach checks, and Wilson lower-bound calculations.
5. **Persistence Layer (SQLAlchemy 2.0 + SQLite + Private Filesystem):** Persists 10 normalized relational tables in `<DATA_DIR>/campusvoice.db` with `PRAGMA foreign_keys=ON`, `BEGIN IMMEDIATE` serialized write locks, and the deterministic `wilson_score(up, down)` SQLite UDF. Image attachments live outside SQLite in a non-mounted `<DATA_DIR>/uploads/` directory under randomized 32-hex UUID filenames.

---

## 2. Technology Stack & Exact Pinned Versions

### Backend Stack (`backend/requirements.txt` & Verified `.venv` Runtime)

| Layer | Package / Runtime | Exact Version | Engineering Role & Justification |
| :--- | :--- | :--- | :--- |
| **Runtime** | Python | `3.12` (verified `3.12.14`) | Modern union typing (`X \| Y`), enforced by `start.py`, full binary wheel compatibility with pinned dependencies. |
| **Web Framework** | `fastapi` | `0.115.0` | Declarative OpenAPI 3.1 schema generation, Pydantic v2 validation, and composable dependency injection for RBAC. |
| **ASGI Toolkit** | `starlette` *(transitive)* | `0.38.6` | HTTP middleware, `CORSMiddleware`, and `FileResponse` streaming. *(Has published DoS advisory — see Doc 10.)* |
| **ASGI Server** | `uvicorn[standard]` | `0.30.6` | Fast local ASGI server executed with `--no-access-log` to avoid logging URLs/metadata to stdout. |
| **ORM & Database** | `sqlalchemy` + SQLite3 | `2.0.35` + stdlib | Parameterized SQL queries, declarative 10-table ORM, `connect` hook for `PRAGMA foreign_keys=ON` & `wilson_score` UDF, and zero-server single-file persistence. |
| **Validation** | `pydantic` + `email-validator` | `2.9.2` + `2.2.0` | Strict schemas (`extra="forbid"`, `StrictBool`, string bounds, UTC timestamp serialization, RFC `EmailStr`). |
| **Multipart Uploads** | `python-multipart` | `0.0.9` | Parses `multipart/form-data` complaint submissions with optional image files. *(Has published advisory — see Doc 10.)* |
| **Password Hashing** | `passlib[bcrypt]` + `bcrypt` | `1.7.4` + `4.0.1` | Adaptive salted bcrypt hashing configured at cost 12; `bcrypt 4.0.1` pinned specifically for `passlib 1.7.4` compatibility. |
| **Token Signing** | `python-jose[cryptography]` | `3.3.0` | Symmetric HS256 JWT signing/verification with issuer, expiration, subject, and session-version checks. *(See Doc 10 advisory note.)* |
| **Algorithms & Tests** | Python stdlib (`re`, `difflib`, `math`, `unittest`) | Python `3.12` | Zero-external-dependency priority rules, `SequenceMatcher`, Wilson bound, and live-HTTP/SQLite test suites. |

### Frontend Stack (`frontend/package.json` & `frontend/package-lock.json`)

| Layer | Package / Tool | `package.json` Spec | `package-lock.json` Resolved | Active Usage & Justification |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `>=22.12.0` | Verified `v22.23.1` (prior docs: `v24.22.1`) | Required by Vite 8 and ESM Playwright verification scripts. |
| **UI Framework** | `react` / `react-dom` | `^19.2.8` | `19.2.8` | Component-driven SPA with `React.lazy` dashboard splitting, `useId` accessible labels, and React Context auth state. |
| **Routing** | `react-router-dom` | `^7.18.3` | `7.18.3` | 12 declarative routes, URL-synchronized feed/queue filters (`useSearchParams`), and `ProtectedRoute` UI redirects. |
| **HTTP Client** | `axios` | `^1.20.0` | `1.20.0` | Shared client (`src/api/client.js`) attaching `withCredentials: true` and `X-CampusVoice-Request: 1` automatically. |
| **Charts** | `recharts` | `^3.10.1` | `3.10.1` | Responsive SVG `LineChart` (14-day UTC trends) and horizontal `BarChart`s with `accessibilityLayer`, lazy-loaded on `/dashboard`. |
| **Icons** | `lucide-react` | `^1.39.0` | `1.39.0` | Tree-shakable SVG icons used consistently across navigation, badges, forms, and feedback alerts. |
| **CSS & Styling** | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.19` / `^8.5.26` / `^10.5.4` | `3.4.19` / `8.5.26` / `10.5.4` | Tailwind utilities paired with SWSC CSS custom properties (`index.css`, `tailwind.config.js`). |
| **Build & Lint** | `vite` / `@vitejs/plugin-react` / `oxlint` | `^8.2.2` / `^6.1.0` / `^1.79.0` | `8.2.2` / `6.1.1` / `1.81.0` | Fast ESM dev server with `/api` proxy, production bundling, and fast Rust-based React/hooks linting. |
| **Type Stubs (Dev)** | `@types/react` / `@types/react-dom` | `^19.2.18` / `^19.2.4` | `19.2.18` / `19.2.5` | IDE IntelliSense support for JSX files (no TypeScript compilation step configured). |
| **Inherited Unused Packages** | `framer-motion`, `date-fns`, `clsx` | `^13.1.1`, `^4.4.0`, `^2.1.1` | `13.1.1`, `4.4.0`, `2.1.1` | **Not imported anywhere in `frontend/src/`** (retained in manifest as unused legacy entries). `Home.jsx` uses pure CSS and `utils/format.js` uses native `Intl.DateTimeFormat`. |
| **Containers (Optional)** | Docker (`python:3.12-slim`, `node:22-alpine`, `nginx:alpine`) | Compose v2 | Unverified at runtime | Optional containerized deployment; root `package-lock.json` is an inherited file outside the `frontend/` install boundary. |

---

## 3. Architectural & Workflow Diagrams

### 3.1 System Architecture Diagram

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
  ORM --> DB[("SQLite campusvoice.db (10 Tables + wilson_score UDF)")]
  Policy --> Files[("Private uploads/ Directory (UUID PNG/JPEG)")]
```

### 3.2 Role-Based Use Case Overview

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

### 3.3 Enforced Complaint Lifecycle State Machine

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

### 3.4 Request Authentication, CSRF & Visibility Guard Flow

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

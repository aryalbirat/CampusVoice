# Current implementation

The repository contains a React SPA and a synchronous FastAPI application. The active strings, database, seeded data and upstream remote use CivicTrack branding. Refer to the [feature matrix](FEATURE_COMPLETION_MATRIX.md) for each requested feature, status and remaining effort.

## Repository map

| Path | Purpose |
| --- | --- |
| [README.md](../README.md) | Civic demo narrative, quick start, API summary, deployment link and MIT statement. Treat setup versions and production language as historical. |
| [frontend/src](../frontend/src) | SPA entry, pages, navigation, auth context, Axios client, priority preview and assets. |
| [frontend/public](../frontend/public) | Favicon and an icon asset. |
| [frontend](../frontend) | Vite, Tailwind, PostCSS and Oxlint configuration, frontend dependency lock, Nginx and Vercel configuration, template README and tracked `.env`. |
| [backend/app](../backend/app) | App entry, SQLite configuration, models, Pydantic schemas, auth, helpers, seed, router package and upload placeholder. |
| [backend](../backend) | Pinned direct Python dependencies and Dockerfile. |
| [docker-compose.yml](../docker-compose.yml) | Two development services and one named backend volume. |
| [start.sh](../start.sh), [start.bat](../start.bat) | Convenience launchers that install packages, reset the demo database and rewrite frontend `.env`. |
| [root package-lock.json](../package-lock.json) | Empty npm v3 lock with no companion root `package.json`. Run frontend commands from `frontend/`. |

At intake, the repository had 59 tracked files and no `docs/` directory. No staged, unstaged, relevant untracked or ignored local work appeared in Git status. Frontend `.env` is tracked. Only its variable name and local origin type were used. The audit found no application TODO/FIXME/XXX/HACK markers in its source/config search. The following incomplete behaviors come from traced code.

## Student and guest workflows

| Workflow | Frontend → route → storage | Behavior and limitation |
| --- | --- | --- |
| Register, sign in and restore session | [Register](../frontend/src/pages/Register.jsx#L12), [Login](../frontend/src/pages/Login.jsx#L14), [AuthContext](../frontend/src/context/AuthContext.jsx#L10) → [auth routes](../backend/app/routers/auth_router.py#L10) → `users` | JSON forms issue a bearer token. Registration always creates `citizen`. `/me` provides a read-only account record. Sign-out clears browser state. No campus eligibility, user-editing or account recovery workflow. |
| Submit complaint | [Submit](../frontend/src/pages/Submit.jsx#L26) → `GET /api/complaints/categories` then [`POST /api/complaints`](../backend/app/routers/complaints_router.py#L25) → `categories`, `complaints`, `complaint_updates`, optional upload file | Guests and authenticated accounts submit title, description, category and optional location/photo. API accepts optional coordinates. Preview runs locally. Server assigns reference, priority, duplicate pointer and department, then creates the initial timeline entry. |
| Reporter display and anonymity | [Submit guest controls](../frontend/src/pages/Submit.jsx#L155) and [detail byline](../frontend/src/pages/ReportDetail.jsx#L75) → [create logic](../backend/app/routers/complaints_router.py#L55) → `reporter_id`, `reporter_name`, `is_anonymous` | Guest name optional. Logged-in users see neither anonymity nor name controls. API can mark their complaints anonymous while retaining their user FK. Signed-in conventional reports store a null display name. Anonymous guest requests may retain a supplied name in the public API. |
| Public feed and search | [Reports](../frontend/src/pages/Reports.jsx#L17) → [`GET /api/complaints`](../backend/app/routers/complaints_router.py#L92) → `complaints` and `categories` | Public title/description/reference search, status/category/priority filters, four sorts and API paging. Browser requests nine per page. Page button shares a helper that resets page to one. |
| Detail and tracking | [ReportDetail](../frontend/src/pages/ReportDetail.jsx#L24) → [`GET /api/complaints/{id}`](../backend/app/routers/complaints_router.py#L129) → `complaints` and `complaint_updates` | Public numeric-ID lookup renders reference, status, priority, department, duplicate warning and timeline. Search accepts the reference, while the detail path uses an integer ID. |
| Own reports | [MyReports](../frontend/src/pages/MyReports.jsx#L12) → public newest-100 list → client display-name equality | New signed-in named submissions have `reporter_name=null` and usually disappear here. Anonymous submissions do too. Same names can select other reports. No authenticated ownership endpoint. |
| Feedback and discussion | [ReportDetail staff actions](../frontend/src/pages/ReportDetail.jsx#L106) → `PATCH /status`, with `POST /comment` available separately | The timeline can show staff notes. No student discussion composer, student moderation, notifications or resolution ratings. |

## Staff and administrator workflows

| Workflow | Frontend → backend → storage | Actual coverage |
| --- | --- | --- |
| Staff or admin sign-in | [Login](../frontend/src/pages/Login.jsx#L14) → shared login → `users.role` | Reads stored role. Demo seed provisions staff/admin. Public registration cannot choose either role. |
| Shared operations dashboard | [App](../frontend/src/App.jsx#L34), [Dashboard](../frontend/src/pages/Dashboard.jsx#L25) → `GET /api/analytics` and `GET /api/complaints` → global complaint data | Both roles can use it. Queue displays up to 100 reports with optional status filter. The title says “Department dashboard” but the query is global. |
| Routing and assignments | [Submit confirmation](../frontend/src/pages/Submit.jsx#L75), [detail assignment](../frontend/src/pages/ReportDetail.jsx#L144) → [create](../backend/app/routers/complaints_router.py#L55) → `assigned_department` | Copies `Category.department` into a string on the complaint. No person assignment, manager routing, reassignment, queue visibility rules or assignment history. |
| Status and resolution | [Dashboard dropdown](../frontend/src/pages/Dashboard.jsx#L160) or [detail buttons](../frontend/src/pages/ReportDetail.jsx#L39) → [`PATCH /api/complaints/{id}/status`](../backend/app/routers/complaints_router.py#L160) → `complaints` and `complaint_updates` | Staff/admin writes can target any complaint. Detail shows guided transitions. Dashboard and API accept any valid status. Resolve stamps UTC. Reopening keeps the old resolution timestamp. |
| Staff response | Public timeline → [`POST /api/complaints/{id}/comment`](../backend/app/routers/complaints_router.py#L192) → `complaint_updates` | API-only standalone staff note. The authenticated name overrides the request author. The status-change note also becomes a public update. |
| Analytics and SLA | [Dashboard charts](../frontend/src/pages/Dashboard.jsx#L52) → [analytics route](../backend/app/routers/analytics_router.py#L12) → calculated aggregates | Global counts, status/priority/category breakdown, UTC trend, mean resolved duration and current overdue count. No department analytics, exports, alerts or workflow escalation. |
| Admin-only operations | [`require_admin`](../backend/app/auth.py#L64) has no router dependency | No dedicated admin interface or management API for accounts, roles, categories, departments, moderation, reported content, audit logs or manual priority. |

## Community voting

Feed and detail both call [`POST /api/complaints/{id}/upvote`](../backend/app/routers/complaints_router.py#L137). Any caller can add a backing vote. The handler derives a SHA-256 fingerprint from client host and complaint ID, checks `upvotes`, inserts the fingerprint and updates the complaint count and priority in one commit. It rejects an existing fingerprint with 400. The lack of a unique constraint and user association leaves concurrent duplicates and shared-network collisions possible. Vote switching, removal, downvotes and one-account enforcement are absent. “Most backed” sorts by the integer count. [Algorithms](ALGORITHMS.md) documents the priority and SLA interactions.

## Source-level issues to demonstrate carefully

- My Reports mismatch and feed pager reset can make existing cases appear missing.
- A report first commits the complaint, then separately commits its system note. A failure between commits can leave a case without its initial timeline.
- The API counts overdue reports when analytics is read. Threshold changes via upvotes can shorten a case deadline. There is no notification or emergency route.
- An API state change after resolution can leave a historical resolution date visible in trend data even when a case has reopened.
- Dashboard and My Reports catch neither initial request failure nor stale results. Feed uses a loading reset but lacks an explicit fetch-error message.
- A normal frontend request can carry a token for public routes. Server policy still controls who may write. The [security review](SECURITY_AND_PRIVACY.md) records trust boundaries and privacy gaps.

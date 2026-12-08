# 07. Frontend Architecture, UI Design System & Accessibility

Verified directly against `frontend/src/App.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/api/client.js`, `frontend/src/index.css`, `frontend/tailwind.config.js`, and all components/pages under `frontend/src/`.

---

## 1. Frontend SPA Architecture

### 1.1 Route Map & Access Guards (`frontend/src/App.jsx`)

`App.jsx` wraps the entire router in `AuthProvider` and `Shell` (`components/Navbar.jsx`). Route-level `ProtectedRoute` redirects unauthenticated users to `/login` and role mismatches to `/` for UX; authoritative security enforcement always runs server-side on FastAPI.

| Route | Page Component | `ProtectedRoute` Roles | Shell Mode | Key Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `Home` | Public | Public shell | Institutional hero (`campus-community.webp`), role-aware action buttons, 3-step journey cards, privacy explainer, top-3 Wilson community highlights. |
| `/about` | `About` | Public | Public shell | Filing-to-resolution walkthrough, `#privacy` anonymity vs. restricted summary, overview of the 3 decision-support algorithms. |
| `/login` | `Login` | Public | Public shell | Editorial 2-column `AuthFrame`, password visibility toggle, role-based post-login redirect (`/my-reports` or `/dashboard`). |
| `/register` | `Register` | Public | Public shell | Student account creation with client-side 72-byte UTF-8 check and expandable optional `StudyFields`. |
| `/reports` | `Reports` | Public / Signed in | Public or Workspace | URL-synced search, 4 filters (Category, Department, Status, Priority), 5 sort modes, inline `VoteRail` backed by `/vote-state`, comment counts, Wilson score display, 9/page pagination. |
| `/reports/:id` | `ReportDetail` | Public / Signed in (API-scoped) | Public or Workspace | Full summary, priority meter, authorized attachment download, advisory duplicate warning, vote buttons, `CommunityDiscussion`, guarded edit/withdraw modal (`<dialog>`), staff lifecycle/response composer, admin reassignment, private chronological timeline. |
| `/submit` | `Submit` | `["citizen"]` | Workspace | Continuous 5-section `<fieldset>` intake form with live office & visibility preview (sticky desktop aside + inline mobile summary), 5 MiB size guard, confirmation screen with reference & duplicate link. |
| `/my-reports` | `MyReports` | `["citizen"]` | Workspace | Personalized student banner showing saved study profile badge, 4 exact account-wide KPI stats, owned case history (20/page), resolution progress `<progress>` bar, `#notifications` list with mark-read, community highlights, collapsible `StudyProfile` editor. |
| `/dashboard` | `Dashboard` *(lazy-loaded)* | `["staff", "admin"]` | Workspace | Role-adapted header (orange-accent staff vs. navy admin), 4 KPI stats, Recharts 14-day `LineChart` & horizontal `BarChart`s (each paired with accessible `<details>` data tables), department performance table & recent activity list (admin), status distribution bar, searchable/filterable case queue with overdue badges. |
| `/administration` | `Administration` | `["admin"]` | Workspace | Create/rename campus departments (showing `Handles restricted complaints` badge), staff directory with inline reassignment, and native `<dialog>` modal for adding staff accounts. |
| `/administration/governance` | `Governance` | `["admin"]` | Workspace | Tabbed URL-driven governance workspace (`?view=students` vs. `?view=comments`): searchable student directory with suspend/restore confirmation modal, and published/hidden comment moderation queue with hide/restore confirmation modal. |
| `*` | `NotFound` | Public | Public or Workspace | Actionable recovery state linking back to `/` and `/reports`. |

### 1.2 Session State, HTTP Client & Code Splitting
- **HTTP Client (`frontend/src/api/client.js`):** Configured via `axios.create({ baseURL: import.meta.env.VITE_API_URL || "", withCredentials: true, headers: { "X-CampusVoice-Request": "1" } })` so every request sends the `HttpOnly` cookie and custom CSRF protection header automatically.
- **Session Bootstrap (`frontend/src/context/AuthContext.jsx`):** Clears any legacy pre-cookie JWT (`civictrack_token`) from `localStorage` on mount, queries `GET /api/auth/me` with `AbortController`, and exposes `{ user, loading, login, register, logout, updateStudyProfile }`.
- **Anti-Flicker Workspace Gate (`Navbar.jsx`):** While `loading` is true on non-public workspace routes, `Shell` renders `<Loading>Checking your session…</Loading>` instead of flashing guest navigation prior to workspace rendering.
- **Lazy Chart Bundling:** `const Dashboard = lazy(() => import("./pages/Dashboard"))` isolates Recharts into a `400.92 kB` lazy chunk (`114.28 kB` gzip) so public and student routes only load the `376.75 kB` (`115.60 kB` gzip) initial JS bundle.
- **Shared Component Library (`components/`):** `UI.jsx` (`PageHeading`, `SectionHeading`, `Feedback`, `EmptyState`, `Loading`, `PasswordField`, `Stats`, `Pager`), `Badge.jsx` (`PriorityBadge`, `StatusBadge`, `RestrictedBadge`), `Brand.jsx`, `AuthFrame.jsx`, `CommunityDiscussion.jsx`, `ProtectedRoute.jsx`, `StudyFields.jsx`, `StudyProfile.jsx`, and `Footer.jsx`.

---

## 2. SWSC Design System & Accessibility

### 2.1 Visual Design Tokens (`frontend/src/index.css` & `tailwind.config.js`)

| Design Role | CSS Token | Hex Value |
| :--- | :--- | :--- |
| Institutional primary | `--navy` | `#10294D` |
| Deep navigation / footer | `--navy-deep` | `#0B203D` |
| Primary interactive blue | `--blue` / `--blue-hover` / `--blue-soft` | `#174B96` / `#103B7B` / `#EAF1FC` |
| Accent & dark-surface focus | `--orange` / `--orange-hover` / `--orange-ink` / `--orange-soft` | `#F68A43` / `#FFA46C` / `#9C4214` / `#FFF0E5` |
| Body & muted text | `--ink` / `--muted` | `#142741` / `#4F627A` |
| Canvas, surface, borders | `--canvas` / `--surface` / `--line` / `--control` | `#F3F6FA` / `#FFFFFF` / `#DCE5EF` / `#71849D` |
| Semantic success & error | `--green` / `--green-soft` / `--red` / `--red-soft` | `#215C46` / `#E7F5EE` / `#9B3038` / `#FCECEF` |
| Keyboard focus (light surfaces) | `--focus` | `#1460BE` |

- **Typography & Geometry:** Offline font stack (`"Aptos", "Segoe UI", system-ui, sans-serif`) for UI copy and `ui-monospace, "Cascadia Code", Consolas, monospace` for reference numbers (`SWSC-YYMM-...`); `4 px` spacing grid; `8 px` control radius / `14 px` panel radius; `44 px` minimum button/input height.
- **Responsive Breakpoints:** `1240 px`, `1024 px` (desktop collapsible sidebar switches to native `<dialog>` mobile drawer), `900 px`, `768 px`, `480 px`, and `380 px`.

### 2.2 Accessibility Controls Implemented
- **Skip Link & Semantic Landmarks:** `Skip to content` jumps focus directly to `#main-content`; pages use `<header>`, `<nav>`, `<main>`, `<aside>`, and `<footer>`.
- **Keyboard & Dialog Focus:** `:focus-visible` outlines (`3 px` Focus Blue on light surfaces, Accent Orange on navy surfaces); native `<dialog>` modals support backdrop dismissal, `Escape` key handling, and automatic focus restoration to the triggering button.
- **Accessible Charts & Tables:** Recharts `LineChart` and `BarChart` enable `accessibilityLayer` and pair every chart with an expandable `<details>` semantic HTML `<table>` (`View data table`); wide operational tables sit inside keyboard-focusable `.table-scroll` (`tabIndex={0}`, `role="region"`) wrappers.
- **ARIA & Motion Preferences:** `aria-pressed` on vote and password-visibility toggles, `aria-current="page"` on active navigation/pagination, `aria-live="polite"` on result/vote counters, `role="alert"` / `role="status"` feedback banners, and `@media (prefers-reduced-motion: reduce)`.

### 2.3 Visual Redesign Evolution & Bespoke Campus Artwork
- **Two Refinement Passes:** Pass 1 moved resolution progress into the student overview support column, added an inline mobile submission preview, restored the status distribution bar, and consolidated duplicate assignment labels. Pass 2 raised form control border contrast (`--control: #71849D` passing `≥ 3:1`), kept the sort label on one line, and improved modal focus/dismissal and session-boot gating.
- **Bespoke Hero Artwork (`frontend/src/assets/campus-community.webp`):** A `1130 × 848` (`180.66 kB`) original fictional Kathmandu campus illustration created with ImageGen and encoded locally with Sharp (no external CDN dependency):
  > *Prompt summary:* Landscape 4:3 candid scene of three adult Nepali university students conversing on a clean white-and-cobalt modern Kathmandu college walkway with subtle orange architectural accents, soft afternoon sun, and no logos, text, or watermarks.

---

## 3. Visual Assets Manifest (32 Final Screenshots in `docs/assets/`)

All 32 screenshots below were captured from the live running application using synthetic demo data and are stored in `docs/assets/`. Every path below is relative to `docs/`.

| Screenshot Path | Size | Depicts | Suggested Report Chapter | Ready-to-Use Academic Figure Caption |
| :--- | :---: | :--- | :--- | :--- |
| [assets/landing.png](assets/landing.png) | 590.3 KB | Desktop (`1440 px`) institutional landing page with SWSC hero, journey strip, privacy card, and highlights. | Ch. 1 / Ch. 6 | *Figure X.1: CampusVoice – SWSC institutional landing page showcasing student portal navigation, confidentiality overview, and Wilson-ranked highlights.* |
| [assets/landing-mobile.png](assets/landing-mobile.png) | 217.5 KB | Mobile (`390 px`) responsive landing page layout. | Ch. 6 / Ch. 8 | *Figure X.2: Mobile responsive landing page at 390 px viewport width with stacked hero and zero horizontal overflow.* |
| [assets/about.png](assets/about.png) | 92.3 KB | "How CampusVoice works" page explaining filing steps, `#privacy`, and the three backend algorithms. | Ch. 1 / Ch. 5 | *Figure X.3: Public methodology and privacy overview page explaining automatic routing, duplicate review, and Wilson score ranking.* |
| [assets/login.png](assets/login.png) | 382.7 KB | Desktop login screen inside two-column editorial `AuthFrame`. | Ch. 6 / Ch. 7 | *Figure X.4: CampusVoice authentication screen supporting student, department staff, and administrator sign-in.* |
| [assets/login-error.png](assets/login-error.png) | 40.4 KB | Login alert state displaying generic `"Incorrect email or password"` (`role="alert"`). | Ch. 7 / Ch. 8 | *Figure X.5: Authentication error handling displaying a non-enumerating credential alert on failed login.* |
| [assets/registration.png](assets/registration.png) | 382.0 KB | Student registration screen with 10–72 byte password guidance. | Ch. 6 | *Figure X.6: Student self-registration form enforcing password bounds and server-assigned `citizen` role.* |
| [assets/registration-study-profile.png](assets/registration-study-profile.png) | 403.8 KB | Registration screen with expanded optional SWSC study profile fields (`BCA`/`BBM`/`BBS`/`BSW`, semester, year). | Ch. 6 | *Figure X.7: Student registration screen with optional private study profile disclosure expanded.* |
| [assets/student.png](assets/student.png) | 161.7 KB | Desktop student workspace (`/my-reports`) showing welcome banner, 4 KPI stats, cases, progress, notifications, and study profile. | Ch. 6 | *Figure X.8: Authenticated student workspace showing ownership-scoped complaint history, resolution progress, and in-app notifications.* |
| [assets/student-mobile.png](assets/student-mobile.png) | 50.4 KB | Mobile (`390 px`) student workspace layout. | Ch. 8 | *Figure X.9: Student workspace rendered at 390 px mobile viewport width confirming responsive grid stacking.* |
| [assets/persistent-study-profile.png](assets/persistent-study-profile.png) | 57.1 KB | Student workspace displaying saved study profile badge (`BCA · Semester 4 · Year 2`) and `"Study profile saved."` confirmation. | Ch. 6 / Ch. 8 | *Figure X.10: Persistent student study profile saved to SQLite `study_profiles` and displayed privately in the student workspace.* |
| [assets/mobile-navigation.png](assets/mobile-navigation.png) | 20.7 KB | Native `<dialog>` mobile navigation drawer open on narrow viewport. | Ch. 6 / Ch. 8 | *Figure X.11: Accessible native modal navigation drawer on viewports below 1024 px with keyboard Escape dismissal.* |
| [assets/submission.png](assets/submission.png) | 107.9 KB | Desktop 5-section grievance intake form (`/submit`) with sticky routing & privacy preview aside. | Ch. 6 | *Figure X.12: Structured five-section student grievance submission form with live department routing and privacy preview.* |
| [assets/submission-mobile.png](assets/submission-mobile.png) | 37.9 KB | Mobile (`390 px`) submission form with inline review summary. | Ch. 8 | *Figure X.13: Mobile grievance submission layout with inline assignment and visibility summary.* |
| [assets/community.png](assets/community.png) | 106.1 KB | Authenticated student community feed (`/reports`) with filters, Wilson sort, comment counts, and active inline `VoteRail`. | Ch. 5 / Ch. 6 | *Figure X.14: Authenticated community feed displaying multi-criteria filters, inline up/down voting controls, comment counts, and Wilson scores.* |
| [assets/community-guest.png](assets/community-guest.png) | 90.9 KB | Unauthenticated guest community feed with disabled vote rail and login prompt. | Ch. 6 | *Figure X.15: Public guest view of the community feed showing read-only access and login prompt for voting.* |
| [assets/community-loading.png](assets/community-loading.png) | 38.8 KB | Controlled loading state (`role="status"`) on community feed. | Ch. 8 | *Figure X.16: Verified asynchronous loading state feedback on the community feed.* |
| [assets/community-error.png](assets/community-error.png) | 39.8 KB | Controlled HTTP `503` error alert (`role="alert"`) on community feed. | Ch. 8 | *Figure X.17: Verified error recovery state when the backend complaints feed returns HTTP 503.* |
| [assets/public-case.png](assets/public-case.png) | 73.6 KB | Guest view of public complaint detail showing summary, priority bar, and hidden official timeline notice. | Ch. 6 / Ch. 7 | *Figure X.18: Public complaint detail view demonstrating separation of public case summary from restricted official timeline notes.* |
| [assets/student-case.png](assets/student-case.png) | 107.2 KB | Owner view of complaint detail showing authorized timeline, edit/withdraw controls, and community discussion. | Ch. 6 | *Figure X.19: Student owner detail view displaying authorized chronological timeline and pending self-service actions.* |
| [assets/public-student-discussion.png](assets/public-student-discussion.png) | 72.9 KB | Public student discussion panel with anonymous owner posting as `"Anonymous student"` and live comment count. | Ch. 6 / Ch. 7 | *Figure X.20: Public student discussion section enforcing anonymous display for an anonymous grievance owner.* |
| [assets/staff.png](assets/staff.png) | 134.8 KB | Desktop Department Officer dashboard (`/dashboard`) showing department KPIs, prioritized queue, charts, and status breakdown. | Ch. 6 | *Figure X.21: Department staff dashboard scoped to Facilities showing prioritized queue, overdue indicators, and public-only analytics.* |
| [assets/staff-mobile.png](assets/staff-mobile.png) | 46.1 KB | Mobile (`390 px`) Department Officer dashboard. | Ch. 8 | *Figure X.22: Department staff dashboard at 390 px width with responsive charts and scrollable queue table.* |
| [assets/staff-case.png](assets/staff-case.png) | 100.3 KB | Staff case detail with official response composer, valid lifecycle transition buttons, and timeline. | Ch. 6 | *Figure X.23: Department staff case handling interface exposing server-gated lifecycle transitions and official response tools.* |
| [assets/administrator.png](assets/administrator.png) | 244.6 KB | Desktop Administrator dashboard (`/dashboard`) with college-wide KPIs, 14-day trend, charts, department performance table, activity, and global queue. | Ch. 6 | *Figure X.24: Administrator analytics dashboard showing college-wide 14-day UTC trends, department resolution metrics, and global case queue.* |
| [assets/administrator-mobile.png](assets/administrator-mobile.png) | 41.7 KB | Mobile (`390 px`) Administrator dashboard. | Ch. 8 | *Figure X.25: Administrator dashboard responsive layout at 390 px mobile width.* |
| [assets/admin-case.png](assets/admin-case.png) | 115.4 KB | Administrator complaint detail showing department reassignment selector alongside lifecycle actions and timeline. | Ch. 6 | *Figure X.26: Administrator case detail interface supporting privacy-compatible department reassignment.* |
| [assets/administration.png](assets/administration.png) | 91.6 KB | Departments & staff directory (`/administration`) showing office creation/renaming and staff assignments. | Ch. 6 | *Figure X.27: Administrator department and staff directory managing stable office IDs and staff queue assignments.* |
| [assets/staff-dialog.png](assets/staff-dialog.png) | 88.9 KB | Native `<dialog>` modal for provisioning a new staff account inside `/administration`. | Ch. 6 | *Figure X.28: Accessible modal dialog for administrator staff account provisioning.* |
| [assets/student-accounts.png](assets/student-accounts.png) | 107.9 KB | Governance student directory (`/administration/governance`) showing search and active/suspended access badges. | Ch. 7 | *Figure X.29: Administrator student access directory omitting private study profiles while providing access controls.* |
| [assets/student-account-moderation.png](assets/student-account-moderation.png) | 67.4 KB | Governance student directory after suspending a student account (`Suspended` badge and `Restore access` button). | Ch. 7 / Ch. 8 | *Figure X.30: Suspended student account state following administrator revocation of active sessions via `session_version`.* |
| [assets/community-moderation.png](assets/community-moderation.png) | 87.4 KB | Governance comment moderation queue (`/administration/governance?view=comments`) showing published comments. | Ch. 7 | *Figure X.31: Administrator comment moderation queue listing published community comments with hide controls.* |
| [assets/comment-moderation.png](assets/comment-moderation.png) | 67.9 KB | Governance hidden comments queue showing moderation timestamp and `Restore comment` action. | Ch. 7 / Ch. 8 | *Figure X.32: Hidden comment moderation view recording review timestamp and supporting non-destructive restoration.* |

### Additional Static Assets in `frontend/`
- **Active:** `frontend/src/assets/campus-community.webp` (`176.43 KiB`, `1130 × 848` hero/auth illustration) and `frontend/public/favicon.svg` (`0.36 KiB`).
- **Inherited Unused Starter Assets:** `frontend/public/icons.svg`, `frontend/src/assets/hero.png`, `frontend/src/assets/react.svg`, `frontend/src/assets/vite.svg` (retained in repository, unreferenced by application code).

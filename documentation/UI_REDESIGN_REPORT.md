# CampusVoice – SWSC UI redesign report

CampusVoice now has an institutional public site and a role-based workspace. The redesign keeps the React application and existing grievance workflows. The before-and-after screenshots use the running application, local demo accounts and synthetic records.

## Southwestern State College reference

The official homepage uses a utility area for access links, grouped institutional navigation, a photo-led hero with admissions and programme actions, modular academic and campus-life sections, and a multi-column footer. The official campus imagery shows white buildings and glass with saturated blue and orange. Clear action hierarchy, strong blue-and-white contrast, orange emphasis, and student life photography informed this design. [SWSC homepage](https://southwestern.edu.np/) · [SWSC academic publications](https://southwestern.edu.np/publications/calendars)

The web reader returned the homepage content and indexed official imagery. Direct Chrome navigation returned `net::ERR_NETWORK_ACCESS_DENIED`. PowerShell also reported a denied connection to port 443. Computed stylesheet colors, typefaces, dimensions and button shapes therefore remain unverified. The hex values below are CampusVoice’s adapted tokens. The project uses its own mark and a fictional campus image. It identifies itself as an independent academic prototype.

## Skills and tools

| Local skill | Application |
| --- | --- |
| Frontend Design | Set the institutional direction, redesigned information hierarchy, and guided two visual refinement passes. |
| Accessibility | Guided labels, semantic landmarks, keyboard focus, native dialogs, readable status names, chart tables and contrast checks. |
| Playwright CLI | Guided repeatable browser interaction and viewport checks. Bundled Playwright ran the checked-in test scripts. |
| Ponytail | Kept the React and API architecture and limited backend additions to read models needed by the new views. |
| Imagegen | Built-in generation produced a fictional campus scene. The local WebP was downsampled and encoded with existing Sharp tooling. |

The Agent Browser skill was present. Its CLI was unavailable on PATH, so verification used the installed Playwright with Chrome and Edge. Suitable skills and tools were already installed. This change adds no npm dependencies or new skills.

## Design system

| Role | Token | Color |
| --- | --- | --- |
| Institutional primary | Navy | `#10294D` |
| Sidebar and footer | Deep navy | `#0B203D` |
| Main actions and links | Blue | `#174B96` |
| Primary hover | Dark blue | `#103B7B` |
| Accent and focus on navy | Orange | `#F68A43` |
| Accent hover | Light orange | `#FFA46C` |
| Body text | Ink | `#142741` |
| Secondary text | Muted | `#4F627A` |
| App background and white surfaces | Canvas / surface | `#F3F6FA` / `#FFFFFF` |
| Borders and form control outlines | Line / control | `#DCE5EF` / `#71849D` |
| Informational states | Blue surface / blue text | `#EAF1FC` / `#174B96` |
| Warning and high priority | Orange surface / orange text | `#FFF0E5` / `#9C4214` |
| Success and resolved | Green surface / green text | `#E7F5EE` / `#215C46` |
| Error and critical | Red surface / red text | `#FCECEF` / `#9B3038` |
| Keyboard focus on light surfaces | Focus blue | `#1460BE` |

The UI uses an offline Aptos, Segoe UI and system sans-serif stack. Reference numbers use the platform monospace stack. The type scale spans small form and table labels, body text, page headings and a separate editorial hero. Spacing uses a 4 px base. Standard corners are 8 px, raised surfaces 14 px, and shadows are limited to floating surfaces or the hero image. Buttons have primary, secondary, accent, quiet and destructive variants. Interactive controls use a 44 px minimum height. Lucide line icons have text or accessible names where they carry meaning.

CSS variables live in [index.css](../frontend/src/index.css) and map into [Tailwind](../frontend/tailwind.config.js). Shared components cover headings, feedback, loading, pagination, metrics, password visibility and badges. Responsive changes use breakpoints at 1240, 1024, 900, 768, 480 and 380 px. The workspace switches from a collapsible sidebar to a native mobile drawer below 1024 px. Wide data tables scroll within keyboard-focusable regions.

## Redesigned pages

| Area | New presentation |
| --- | --- |
| Landing, how it works, error route | White institutional masthead, navy editorial hero, quick actions, explicit privacy guidance, footer credit and actionable missing-page state. |
| Login and registration | Two-column editorial layout, mobile stack, labeled inputs, password visibility, validation, busy feedback and optional study details stored in the student account. |
| Student overview and My Complaints | Personalized welcome, front-loaded submission action, exact account-scoped statistics, recent cases, resolution progress, private notifications and community highlights. |
| Community feed | Search, category/department/status/priority filters, sort, pagination, richer complaint cards, published comment counts and direct up/down voting with server-supplied eligibility. |
| Submission and confirmation | One continuous five-section form, office and privacy preview, file control, private/public choices, reference number and duplicate suggestion. |
| Complaint detail | Summary, evidence, priority, reassignment, public student discussion, separate private timeline and official response composer, and pending withdrawal confirmation. |
| Staff dashboard | Department identity, prioritized and searchable case queue, new cases shortcut, overdue flags, and public-only status and priority distributions. |
| Administrator dashboard and management | Public grievance trends, category/status/priority breakdowns, per-department resolution measures, authorized case activity, pending review, staff/department directory with add-staff dialog, student suspension and reinstatement, and comment hide/restore controls. |

Official department updates stay in the authorized timeline. Active students can comment on open public cases. Counts track published comments, including after moderation. Restricted and withdrawn complaints have no public discussion. Programme, semester and academic year are optional account fields visible to the signed-in student. Student suspension invalidates old sessions while preserving case records.

## Before and after

| Screen | Before | After |
| --- | --- | --- |
| Landing | [Previous landing](ui-redesign/before/landing.png) | [Institutional landing](ui-redesign/after/landing.png) |
| Login | [Previous login](ui-redesign/before/login.png) | [New login](ui-redesign/after/login.png) · [Registration study profile](ui-redesign/after/registration-study-profile.png) |
| Student workspace | [Previous My Complaints](ui-redesign/before/student.png) | [Student overview](ui-redesign/after/student.png) |
| Community feed | [Previous community list](ui-redesign/before/community.png) | [Voting and filters](ui-redesign/after/community.png) |
| Grievance submission | [Previous form](ui-redesign/before/submission.png) | [Structured form](ui-redesign/after/submission.png) |
| Administrator | [Previous dashboard](ui-redesign/before/administrator.png) | [Analytics dashboard](ui-redesign/after/administrator.png) |
| Student mobile | [Previous mobile view](ui-redesign/before/student-mobile.png) | [New mobile view](ui-redesign/after/student-mobile.png) |

Additional evidence includes [staff workspace](ui-redesign/after/staff.png), [complaint timeline and responses](ui-redesign/after/staff-case.png), [department directory](ui-redesign/after/administration.png), [staff modal](ui-redesign/after/staff-dialog.png), [mobile drawer](ui-redesign/after/mobile-navigation.png), [loading](ui-redesign/after/community-loading.png), [error](ui-redesign/after/community-error.png), [public discussion](ui-redesign/after/public-student-discussion.png), [saved study profile](ui-redesign/after/persistent-study-profile.png), [comment moderation](ui-redesign/after/comment-moderation.png), and [student access controls](ui-redesign/after/student-account-moderation.png). Loading and error screenshots used controlled intercepted responses to exercise real frontend states.

The first visual pass moved resolution progress into the student overview’s support column, added an inline mobile submission review, brought back the relabeled status distribution and consolidated duplicated assignment information. The second pass corrected the form control boundary from a measured 2.71:1 contrast, kept the sort label on one line and improved modal focus and dismissal. The final capture also exposed a brief guest-to-workspace render during session startup, so the shell now waits for the account check before rendering workspace routes.

## Verification

| Check | Actual result |
| --- | --- |
| `node tests/ui-redesign.mjs` with bundled Playwright | 112 page/viewport checks per browser across 16 page and role combinations. Widths 1920, 1440, 1280, 1024, 768, 390 and 360 px. Charts retained nonzero widths, pages had no horizontal overflow, and nine contrast token pairs passed. Inline voting, office filters, staff search, focus restoration, password visibility, loading and errors passed. |
| `node tests/governance-smoke.mjs` | Verified study profile persistence across independent sessions, published comments and counts, anonymous ownership, hide and restore, and account suspension with session invalidation. |
| `node tests/browser-smoke.mjs` | Chrome regression A–F passed. The test used labeled controls and a scoped assignment result locator after the relayout. |
| `.venv/Scripts/python.exe -m unittest discover -s tests -v` from `backend` | 12 tests passed in 26.528 seconds. This includes original and version-one schema upgrades, the existing case workflows, public/private discussion boundaries, and the student access lifecycle. |
| `.venv/Scripts/python.exe evaluate_algorithms.py` from `backend` | Priority 18/18, Wilson 10/10 within tolerance, duplicate F1 0.667 at threshold 0.68. |
| `node node_modules/oxlint/bin/oxlint --format=default` | 0 warnings and 0 errors. |
| `node node_modules/vite/bin/vite.js build` | Vite 8.2.2 passed. Initial JS was 376.75 kB and the lazy dashboard chunk was 400.92 kB before compression. |
| Windows demo startup | `start.bat --demo` worked with Python 3.12.14 and the installed Node 24.22.1 runtime and dependencies. |

Run the browser tests from `frontend` with a fresh demo database and Chrome or Edge. Set `CAMPUSVOICE_BROWSER_CHANNEL=msedge` for the responsive and governance suites in Edge. If Playwright is installed outside the project, set `CAMPUSVOICE_PLAYWRIGHT` to its ES module path. Set `CAMPUSVOICE_SCREEN_DIR` to capture screenshots with the UI suite. Setup commands and demo accounts appear in the [README](../README.md).

## Changed files

- **Application shell and design system:** `frontend/src/App.jsx`, `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/public/favicon.svg`, and components for brand, navigation, footer, auth frame, badges, protected routes and reusable UI, discussion and study details.
- **Application screens and utilities:** all page modules under `frontend/src/pages/`, `frontend/src/utils/format.js` and `frontend/src/utils/studyProfile.js`.
- **API and persistence:** the complaint, analytics, authentication and admin routers, request/response schemas and additive SQLite version-two initializer. Existing vote, lifecycle and complaint permission contracts remain in place.
- **Verification:** `frontend/tests/browser-smoke.mjs`, `frontend/tests/ui-redesign.mjs`, `frontend/tests/governance-smoke.mjs`, `backend/tests/test_workflows.py` and the screenshots under `documentation/ui-redesign/`.
- **Imagery:** [campus-community.webp](../frontend/src/assets/campus-community.webp), 1130 × 848 pixels and 180.66 kB, generated with the built-in ImageGen tool. The generation prompt appears below.

## Image generation prompt

> Create a photorealistic-natural, premium editorial photograph for the right side of a college student-services website hero. Landscape 4:3 crop, eye-level candid image, three diverse adult Nepali university students in their early twenties having a friendly conversation on a modern fictional Kathmandu college walkway, wearing natural casual knitwear and overshirts, with notebooks and one backpack. One woman at left, one woman at center, one man at right, distinct natural poses. Clean white concrete campus architecture, vivid but restrained cobalt window panels and a narrow warm orange architectural accent, planted trees and low foothills suggested in the distance. Crisp soft afternoon sun, rich institutional blue and naturally warm skin tones, magazine reportage composition, the human group centered low enough to fit desktop crops. No logos, no recognizable or real institution, no writing, no text, no watermarks, no graphics or frame. Deliver a single polished realistic image suitable as a local original asset.

## Remaining limitations

Chrome and Edge share the Chromium engine. Formal accessibility conformance, Firefox, WebKit and physical device testing remain outside this verification. The previous blocked clean-install and security advisory checks still apply. No registry installation was required for this redesign. [Setup and registry limitations](SETUP_AND_EXECUTION.md)

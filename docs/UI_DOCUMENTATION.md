# User interface and experience

The app renders as **CivicTrack**. CampusVoice naming, language and college categories remain proposed. Below is an inventory of the actual SPA. Page states and behavior were read in source. [Routes](../frontend/src/App.jsx#L25)

| Page | Access | Behavior and UX states |
| --- | --- | --- |
| `/` [Home](../frontend/src/pages/Home.jsx) | Public | Animated hero and CTA, headline statistics, a four-item priority-sorted feed and API-fed category section. Requests lack explicit UI errors. |
| `/reports` [Reports](../frontend/src/pages/Reports.jsx) | Public | Case list/cards with reference, status, priority, category, location, optional thumbnail and backing control. Search, filters, order and pager use URL parameters. Skeleton and empty state exist. Pagination resets clicked page to 1. Failed requests lack a distinct visible error. |
| `/reports/:id` [ReportDetail](../frontend/src/pages/ReportDetail.jsx) | Public read. Staff/admin actions | Full report, byline, location, image, priority meter, assignment, possible duplicate box, vote and ordered timeline. Skeleton and generic “Report not found” error. Staff actions show status buttons and optional note. No standalone staff-comment form. Closed states hide mutation buttons on this page. |
| `/submit` [Submit](../frontend/src/pages/Submit.jsx) | Public | Title, description, category, location, optional image and image preview. Guests see anonymous/name controls. Signed-in users lose both. Live priority preview, validation error, busy submit and success state with reference, resolution route label and detail link. Categories do not show a dedicated load error. |
| `/login` [Login](../frontend/src/pages/Login.jsx) | Public | Email/password, demo autofill, visible error and busy state. Sends citizens to My Reports and elevated roles to Dashboard by default. |
| `/register` [Register](../frontend/src/pages/Register.jsx) | Public | Name/email/password, HTML required controls and a six-character browser minimum, busy/error state. Auto login and redirect to My Reports on success. |
| `/my-reports` [MyReports](../frontend/src/pages/MyReports.jsx) | Valid account | Displays matching recent report titles and badges. Skeleton, list and empty CTA. Fetches public newest 100 and compares display names. Request failure can leave skeleton visible. |
| `/dashboard` [Dashboard](../frontend/src/pages/Dashboard.jsx) | Staff and admin | Global queue, status dropdowns, chart views and KPIs. Analytics-dependent skeleton and list. No explicit error/empty messaging for the queue. Status dropdown offers every enum value. |
| `/about` [About](../frontend/src/pages/About.jsx) | Public | Static CivicTrack explanation. |
| Wildcard [NotFound](../frontend/src/pages/NotFound.jsx) | Public | Client-side missing-route page with return link. |

## Navigation and presentation

The shared [Navbar](../frontend/src/components/Navbar.jsx) links to public reports, submission and about, and presents sign-in or role-appropriate account actions. It has a compact mobile menu and a labelled toggle. [ProtectedRoute](../frontend/src/components/ProtectedRoute.jsx) renders a spinner while session bootstrap runs, redirects unauthenticated users to login and sends role-denied users home. [Footer](../frontend/src/components/Footer.jsx) supplies shared links. [Badges](../frontend/src/components/Badge.jsx) use text plus color for five status and four priority labels.

The dashboard lays out four KPIs, three breakdown charts and a two-series 14-day trend. It uses Recharts in responsive containers. Its case table has horizontal scrolling on narrow screens. Report detail stacks on smaller viewports, and form/report grids use Tailwind breakpoints. Image thumbnails are hidden below the small breakpoint. These are source-backed responsive features. Visual rendering and large/small viewport QA were blocked. [Dashboard](../frontend/src/pages/Dashboard.jsx#L52), [detail](../frontend/src/pages/ReportDetail.jsx#L85), [reports](../frontend/src/pages/Reports.jsx#L124)

## Accessibility notes

- Semantic headings and native links/buttons/selects are present. The menu and anonymity control have explicit labels, and status labels are readable without color.
- Several controls render visible but unassociated labels. Add `htmlFor`/`id` bindings, accessible names for icon-led actions and selects, and a keyboard-visible photo picker.
- Skeletons and errors lack consistent live announcements, and some forms remove native outlines in favor of subtle border feedback. Add announced status, predictable focus and visible focus indicators.
- Complaint photos have empty alt values. Determine an accessible text strategy when the photos convey evidence.
- Charts provide visual legends/tooltips and lack an equivalent accessible data table in the source. Validate contrast, keyboard, screen reader behavior, chart alternatives and reduced motion in a running browser.

No screenshots were captured. Uvicorn, Vite and their required dependencies could not be installed or started in this environment. [Verification](TESTING_AND_VERIFICATION.md)
